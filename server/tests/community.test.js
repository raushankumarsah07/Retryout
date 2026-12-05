import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { AJAX, setup, signup, teardown } from './helpers.js';
import { Problem } from '../src/models/Problem.js';

const PROBLEM = {
  title: 'Discuss Me',
  slug: 'discuss-me',
  type: 'dsa',
  description: 'A problem used to test community threads.',
  difficulty: 'Easy',
  topic: ['Arrays'],
  companyTags: [],
  examples: [],
  testCases: [{ input: '1', expected: '1', isHidden: false }],
  signature: { functionName: 'solve', params: [{ name: 'a', type: 'int' }], returnType: 'int' },
  starterCode: {},
  hints: [],
  solution: '',
  timeLimit: 2,
  order: 2,
  isPublished: true,
};

describe('community', () => {
  let api;
  let app;
  let other;
  let postId;
  before(async () => {
    ({ api, app } = await setup());
    await Problem.create(PROBLEM);
    await signup(api, { email: 'c1@t.dev', name: 'First Poster' });
    other = request.agent(app);
    await other.post('/api/auth/signup').set(AJAX).send({ name: 'Second User', email: 'c2@t.dev', password: 'Passw0rd123' });
  });
  after(teardown);

  it('creates a discussion post and lists it', async () => {
    const res = await api.post('/api/comments').set(AJAX).send({
      kind: 'discussion',
      problem: 'discuss-me',
      content: 'I keep failing on the edge cases. What am I missing?',
    });
    assert.equal(res.status, 201);
    postId = res.body.post.id;
    assert.ok(postId);

    const list = await api.get('/api/comments?kind=discussion&problem=discuss-me&sort=latest');
    assert.ok(list.body.items.some((p) => p.id === postId));
  });

  it('replies, votes and edits own comments', async () => {
    const reply = await api.post(`/api/comments/${postId}/replies`).set(AJAX).send({ content: 'Check the empty-array edge case first.' });
    assert.equal(reply.status, 201);

    const vote = await other.post(`/api/comments/${postId}/vote`).set(AJAX).send({ value: 1 });
    assert.equal(vote.status, 200);
    assert.equal(vote.body.myVote, 1);

    const edit = await api.patch(`/api/comments/${postId}`).set(AJAX).send({ content: 'Updated: check the empty-array edge case first.' });
    assert.equal(edit.status, 200);
  });

  it('blocks editing someone else\'s post', async () => {
    const res = await other.patch(`/api/comments/${postId}`).set(AJAX).send({ content: 'hijack attempt that is long enough' });
    assert.ok([403, 404].includes(res.status));
  });

  it('supports retry stories', async () => {
    const res = await api.post('/api/comments').set(AJAX).send({
      kind: 'story',
      problem: 'discuss-me',
      title: 'Cracked it on attempt 6',
      content: 'What finally clicked was drawing the state transitions on paper before coding.',
      attempts: 6,
      tags: ['motivation'],
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.post.id);
  });
});
