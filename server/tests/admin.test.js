import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { AJAX, makeUser, setup, signup, teardown, tokenFor } from './helpers.js';
import { Problem } from '../src/models/Problem.js';
import { AptitudeQuestion } from '../src/models/AptitudeQuestion.js';

const PROBLEM_BODY = {
  title: 'Admin Test Problem',
  slug: 'admin-test-problem',
  description: 'Created through the admin API in tests.',
  difficulty: 'Medium',
  topic: ['Strings'],
  companyTags: ['TCS'],
  constraints: 'n <= 10^5',
  examples: [{ input: 's = "aba"', output: '"aba"', explanation: '' }],
  testCases: [{ input: '"aba"', expected: '"aba"', isHidden: true, label: '' }],
  signature: { functionName: 'solve', params: [{ name: 's', type: 'string' }], returnType: 'string' },
  compareMode: 'exact',
  starterCode: { python: '# go' },
  hints: ['Palindrome check'],
  solution: 'Two pointers.',
  timeLimit: 2,
  order: 50,
  isPublished: true,
};

const QUESTION_BODY = {
  question: 'What is 15% of 200?',
  type: 'mcq',
  options: ['20', '25', '30', '35'],
  correctAnswer: '30',
  explanation: '10% of 200 is 20, so 15% is 30.',
  shortcut: '10% first, then half.',
  topic: 'Percentages',
  difficulty: 'Easy',
  timeLimit: 60,
  companyTags: ['Infosys'],
  order: 1,
};

describe('admin API', () => {
  let api;
  let app;
  let adminApi;
  let adminToken;
  before(async () => {
    ({ api, app } = await setup());
    await signup(api, { email: 'student@t.dev' });
    const admin = await makeUser({ email: 'boss@t.dev', role: 'admin', name: 'Boss' });
    adminToken = await tokenFor(admin);
    adminApi = request.agent(app);
  });
  after(teardown);

  it('blocks non-admins and guests', async () => {
    const asUser = await api.get('/api/admin/problems');
    assert.equal(asUser.status, 403);
    const anon = request.agent(app);
    const guest = await anon.get('/api/admin/problems');
    assert.equal(guest.status, 401);
  });

  it('lets an admin create, list, update and delete a problem', async () => {
    const created = await adminApi.post('/api/admin/problems').set(AJAX).set('Authorization', `Bearer ${adminToken}`).send(PROBLEM_BODY);
    assert.equal(created.status, 201);
    const id = created.body.problem.id;
    assert.equal(created.body.problem.slug, 'admin-test-problem');

    const list = await adminApi.get('/api/admin/problems').set('Authorization', `Bearer ${adminToken}`);
    assert.ok(list.body.items.some((p) => p.id === id));

    const updated = await adminApi
      .put(`/api/admin/problems/${id}`)
      .set(AJAX)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...PROBLEM_BODY, title: 'Admin Test Problem v2', isPublished: false });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.problem.title, 'Admin Test Problem v2');
    assert.equal(updated.body.problem.isPublished, false);

    const del = await adminApi.delete(`/api/admin/problems/${id}`).set(AJAX).set('Authorization', `Bearer ${adminToken}`);
    assert.equal(del.status, 200);
    assert.equal(await Problem.countDocuments({ slug: 'admin-test-problem' }), 0);
  });

  it('validates problem payloads', async () => {
    const bad = await adminApi
      .post('/api/admin/problems')
      .set(AJAX)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...PROBLEM_BODY, slug: 'Bad Slug!', testCases: [] });
    assert.equal(bad.status, 400);
  });

  it('lets an admin manage aptitude questions', async () => {
    const created = await adminApi.post('/api/admin/aptitude').set(AJAX).set('Authorization', `Bearer ${adminToken}`).send(QUESTION_BODY);
    assert.equal(created.status, 201);
    const id = created.body.question.id;

    const badMcq = await adminApi
      .post('/api/admin/aptitude')
      .set(AJAX)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...QUESTION_BODY, options: ['1', '2'], correctAnswer: '3' });
    assert.equal(badMcq.status, 400);

    const del = await adminApi.delete(`/api/admin/aptitude/${id}`).set(AJAX).set('Authorization', `Bearer ${adminToken}`);
    assert.equal(del.status, 200);
    assert.equal(await AptitudeQuestion.countDocuments({ question: QUESTION_BODY.question }), 0);
  });
});
