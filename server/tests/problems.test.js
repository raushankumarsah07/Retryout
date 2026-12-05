import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Problem } from '../src/models/Problem.js';
import { setup, signup, teardown } from './helpers.js';

const PROBLEM = {
  title: 'Retry Sum',
  slug: 'retry-sum',
  type: 'dsa',
  description: 'Return the sum of two numbers. Written for tests.',
  difficulty: 'Easy',
  topic: ['Arrays'],
  companyTags: ['TCS'],
  constraints: '1 <= a, b <= 100',
  examples: [{ input: 'a = 2, b = 3', output: '5', explanation: '' }],
  testCases: [
    { input: '2\n3', expected: '5', isHidden: false, label: 'Sample' },
    { input: '10\n20', expected: '30', isHidden: true, label: 'Hidden' },
  ],
  signature: { functionName: 'solve', params: [{ name: 'a', type: 'int' }, { name: 'b', type: 'int' }], returnType: 'int' },
  starterCode: { python: '# starter' },
  hints: ['Add them.'],
  solution: 'a + b',
  timeLimit: 2,
  order: 1,
  isPublished: true,
};

describe('problems API', () => {
  let api;
  before(async () => {
    ({ api } = await setup());
    await Problem.create(PROBLEM);
  });
  after(teardown);

  it('lists published problems with filters', async () => {
    const res = await api.get('/api/problems?topic=Arrays&difficulty=Easy');
    assert.equal(res.status, 200);
    assert.ok(res.body.items.some((p) => p.slug === 'retry-sum'));
    const none = await api.get('/api/problems?topic=Graphs');
    assert.equal(none.body.items.length, 0);
  });

  it('returns problem detail without leaking hidden test inputs', async () => {
    const res = await api.get('/api/problems/retry-sum');
    assert.equal(res.status, 200);
    const body = JSON.stringify(res.body);
    assert.ok(!body.includes('10\\n20') && !body.includes('"10\\n20"'));
    assert.ok(body.includes('retry-sum'));
  });

  it('404s on unknown slugs', async () => {
    const res = await api.get('/api/problems/nope-not-here');
    assert.equal(res.status, 404);
  });
});
