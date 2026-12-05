import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { AptitudeQuestion } from '../src/models/AptitudeQuestion.js';
import { setup, signup, teardown } from './helpers.js';

const QUESTION = {
  question: 'A is twice as good as B. Together they finish in 12 days. How long does B take alone?',
  type: 'mcq',
  options: ['18 days', '24 days', '30 days', '36 days'],
  correctAnswer: '36 days',
  explanation: 'A does 2 units/day, B does 1. Together 3 units/day → 36 units total, so B alone takes 36 days.',
  shortcut: 'Work = rate × time; add rates.',
  topic: 'Time & Work',
  difficulty: 'Medium',
  timeLimit: 90,
  companyTags: ['TCS'],
  order: 1,
};

describe('aptitude API', () => {
  let api;
  let questionId;
  before(async () => {
    ({ api } = await setup());
    // A timed test needs a pool of 10; seed nine fillers alongside the main question.
    await AptitudeQuestion.create(QUESTION);
    await AptitudeQuestion.insertMany(
      Array.from({ length: 9 }, (_, i) => ({
        question: `Filler aptitude question ${i + 1}: what is ${i + 2} + ${i + 3}?`,
        type: 'numeric',
        options: [],
        correctAnswer: String(2 * i + 5),
        explanation: `Add the numbers: ${(i + 2) + (i + 3)}.`,
        topic: 'Number Series',
        difficulty: 'Easy',
        timeLimit: 60,
        order: i,
      })),
    );
    const q = await AptitudeQuestion.findOne({ topic: 'Time & Work' });
    questionId = String(q._id);
    await signup(api, { email: 'q@t.dev' });
  });
  after(teardown);

  it('lists questions by topic without revealing answers', async () => {
    const res = await api.get('/api/aptitude/questions?topic=Time%20%26%20Work');
    assert.equal(res.status, 200);
    const item = res.body.items.find((q) => q.id === questionId || q._id === questionId);
    assert.ok(item, 'question listed');
    assert.ok(!('correctAnswer' in item), 'answer hidden from list');
  });

  it('scores a correct answer and unlocks the explanation', async () => {
    const res = await api.post(`/api/aptitude/questions/${questionId}/answer`).set('X-Requested-With', 'XMLHttpRequest').send({ answer: '36 days', timeTaken: 20 });
    assert.equal(res.status, 200);
    assert.equal(res.body.isCorrect, true);

    const solution = await api.get(`/api/aptitude/questions/${questionId}/solution`);
    assert.equal(solution.status, 200);
    assert.ok(solution.body.solution.explanation.includes('36'));
  });

  it('marks a wrong answer and feeds the retry queue', async () => {
    const res = await api.post(`/api/aptitude/questions/${questionId}/answer`).set('X-Requested-With', 'XMLHttpRequest').send({ answer: '18 days', timeTaken: 30 });
    assert.equal(res.status, 200);
    assert.equal(res.body.isCorrect, false);

    const queue = await api.get('/api/retry-queue');
    assert.ok(queue.body.items.some((i) => i.kind === 'aptitude' && i.href.includes('Time%20%26%20Work') || i.kind === 'aptitude'));
  });

  it('creates and submits a timed test', async () => {
    const created = await api.post('/api/aptitude/tests').set('X-Requested-With', 'XMLHttpRequest').send({ size: 10 });
    assert.equal(created.status, 201);
    const test = created.body.test;
    assert.ok(test.questions.length >= 1);

    const submit = await api
      .post(`/api/aptitude/tests/${test.id}/submit`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ answers: test.questions.map((q) => ({ questionId: q.id, answer: q.options?.[0] || '1', timeTaken: 5 })) });
    assert.equal(submit.status, 200);
    assert.ok(submit.body.test);
    assert.ok(Array.isArray(submit.body.test.questions));
  });
});
