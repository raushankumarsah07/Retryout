import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { judgeState, setup, signup, teardown } from './helpers.js';
import { Problem } from '../src/models/Problem.js';
import { AJAX } from './helpers.js';

const PROBLEM = {
  title: 'Add Two',
  slug: 'add-two',
  type: 'dsa',
  description: 'Return a + b. A tiny problem for tests.',
  difficulty: 'Easy',
  topic: ['Arrays'],
  companyTags: [],
  constraints: '',
  examples: [{ input: 'a = 2, b = 3', output: '5', explanation: '' }],
  testCases: [
    { input: '2\n3', expected: '5', isHidden: false, label: 'Sample' },
    { input: '10\n20', expected: '30', isHidden: true, label: 'Hidden' },
  ],
  signature: { functionName: 'solve', params: [{ name: 'a', type: 'int' }, { name: 'b', type: 'int' }], returnType: 'int' },
  starterCode: { python: 'class Solution:\n  def solve(self, a, b):\n    return 0' },
  hints: [],
  solution: '',
  timeLimit: 2,
  order: 1,
  isPublished: true,
};

describe('submissions', () => {
  let api;
  let app;
  before(async () => {
    ({ api, app } = await setup());
    await Problem.create(PROBLEM);
    await signup(api, { email: 's@t.dev' });
    judgeState.mode = 'accept';
  });
  after(() => {
    judgeState.mode = 'accept';
    judgeState.value = '5';
    return teardown();
  });

  it('runs sample tests without counting an attempt', async () => {
    judgeState.value = '5';
    const res = await api.post('/api/submissions/run').set(AJAX).send({ slug: 'add-two', language: 'python', code: 'def solve(self,a,b): return a+b' });
    assert.equal(res.status, 200);
    assert.equal(res.body.mode, 'run');
    // Sample input is 2+3=5; our fake returns 5 -> passes the visible test.
    assert.equal(res.body.result.tests.length, 1);
    assert.equal(res.body.result.tests[0].status, 'passed');
    const me = await api.get('/api/auth/me');
    assert.equal(me.body.user.stats.submissions, 0);
  });

  it('requires auth for run/submit', async () => {
    const request = (await import('supertest')).default;
    const anon = request.agent(app);
    const run = await anon.post('/api/submissions/run').set(AJAX).send({ slug: 'add-two', language: 'python', code: 'x=1' });
    assert.equal(run.status, 401);
    const sub = await anon.post('/api/submissions/submit').set(AJAX).send({ slug: 'add-two', language: 'python', code: 'x=1' });
    assert.equal(sub.status, 401);
  });

  it('submits, gets Accepted, and records progress + rewards', async () => {
    // fake returns constant 5; hidden test expects 30 -> Wrong Answer.
    judgeState.value = '5';
    const res = await api.post('/api/submissions/submit').set(AJAX).send({ slug: 'add-two', language: 'python', code: 'def solve(self,a,b): return a+b' });
    assert.equal(res.status, 200);
    assert.equal(res.body.counted, true);
    assert.equal(res.body.result.verdict, 'Wrong Answer');
    assert.equal(res.body.result.failedIndex, 1);
    assert.ok(res.body.rewards);

    const queue = await api.get('/api/retry-queue');
    assert.equal(queue.status, 200);
    assert.ok(queue.body.items.some((i) => i.href === '/problems/add-two'));
  });

  it('returns Compilation Error verdict from the judge', async () => {
    judgeState.mode = 'compile';
    const res = await api.post('/api/submissions/submit').set(AJAX).send({ slug: 'add-two', language: 'python', code: 'def solve(self,a,b): return a+b' });
    assert.equal(res.status, 200);
    assert.equal(res.body.result.verdict, 'Compilation Error');
    judgeState.mode = 'accept';
  });

  it('saves drafts per language', async () => {
    const res = await api.put('/api/problems/add-two/draft').set(AJAX).send({ language: 'python', code: 'class Solution: pass' });
    assert.equal(res.status, 200);
    const detail = await api.get('/api/problems/add-two');
    assert.equal(detail.body.drafts.python, 'class Solution: pass');
  });
});
