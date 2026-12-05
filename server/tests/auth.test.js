import './env.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { AJAX, setup, signup, teardown } from './helpers.js';

describe('auth', () => {
  let api;
  let app;
  before(async () => {
    ({ api, app } = await setup());
  });
  after(teardown);

  it('signs up, sets an httpOnly cookie and returns the user', async () => {
    const res = await signup(api, { email: 'a@t.dev' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'a@t.dev');
    assert.equal(res.body.user.role, 'user');
    const cookie = res.headers['set-cookie']?.[0] || '';
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /retryout_token=/);

    const me = await api.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'a@t.dev');
  });

  it('rejects duplicate emails and weak passwords', async () => {
    const dup = await signup(api, { email: 'a@t.dev' });
    assert.equal(dup.status, 409);
    const weak = await api.post('/api/auth/signup').set(AJAX).send({ name: 'Weak', email: 'w@t.dev', password: 'short' });
    assert.equal(weak.status, 400);
  });

  it('logs in with the right password and rejects wrong ones', async () => {
    await signup(api, { email: 'b@t.dev', password: 'Passw0rd123' });
    const anon = request.agent(app);
    const bad = await anon.post('/api/auth/login').set(AJAX).send({ email: 'b@t.dev', password: 'wrongpass1' });
    assert.equal(bad.status, 401);
    const good = await anon.post('/api/auth/login').set(AJAX).send({ email: 'b@t.dev', password: 'Passw0rd123' });
    assert.equal(good.status, 200);
    assert.equal(good.body.user.email, 'b@t.dev');
  });

  it('requires the X-Requested-With header on mutations (CSRF guard)', async () => {
    const anon = request.agent(app);
    const res = await anon.post('/api/auth/login').send({ email: 'b@t.dev', password: 'Passw0rd123' });
    assert.equal(res.status, 403);
  });

  it('logs out and clears the session', async () => {
    const res = await api.post('/api/auth/logout').set(AJAX);
    assert.equal(res.status, 200);
    const me = await api.get('/api/auth/me');
    assert.equal(me.body.user, null);
  });
});
