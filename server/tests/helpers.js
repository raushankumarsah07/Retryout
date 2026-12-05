import mongoose from 'mongoose';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

// Mutable fake-judge behaviour. Tests flip `judgeState.mode` / `.value`.
export const judgeState = { mode: 'accept', value: '5' };

/**
 * A judge that never runs code: it parses the encoded stdin (first line is the
 * nonce, second the case count) and emits the driver protocol markers directly,
 * so evaluateRun sees a normal Accepted run with a constant return value.
 */
export function fakeJudge() {
  return {
    name: 'fake-judge',
    live: false,
    async execute({ stdin }) {
      if (judgeState.mode === 'compile') {
        return {
          statusId: 6,
          statusDescription: 'Compilation Error',
          stdout: '',
          stderr: '',
          compileOutput: 'error: something broke',
          message: '',
          time: null,
          memory: null,
        };
      }
      if (judgeState.mode === 'tle') {
        return {
          statusId: 5,
          statusDescription: 'Time Limit Exceeded',
          stdout: '',
          stderr: '',
          compileOutput: '',
          message: '',
          time: null,
          memory: null,
        };
      }
      const [nonce, count] = String(stdin).trim().split('\n');
      const n = Number(count) || 0;
      let stdout = '';
      for (let i = 0; i < n; i += 1) {
        stdout += `__RO${nonce}_S_${i}\n__RO${nonce}_R_${i}_0.5_${judgeState.value}\n`;
      }
      return {
        statusId: 3,
        statusDescription: 'Accepted',
        stdout,
        stderr: '',
        compileOutput: '',
        message: '',
        time: 0.01,
        memory: 1024,
      };
    },
  };
}

export const fakeAi = {
  name: 'offline-test',
  live: false,
  async *stream() {
    yield 'Here is a hint, not the answer.';
  },
};

/** Connect to the test DB, wipe it, and return a supertest agent bound to a cookie jar. */
export async function setup() {
  await mongoose.connect(env.MONGODB_URI_TEST);
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
  const app = createApp({ judge: fakeJudge(), ai: fakeAi });
  return { app, api: request.agent(app) };
}

export async function teardown() {
  await mongoose.disconnect();
}

export const AJAX = { 'X-Requested-With': 'XMLHttpRequest' };

export async function signup(api, { name = 'Test User', email, password = 'Passw0rd123', college = '' } = {}) {
  const res = await api.post('/api/auth/signup').set(AJAX).send({ name, email, password, college });
  return res;
}

export async function makeUser(fields = {}) {
  return User.create({
    name: 'Seed User',
    email: `u${Date.now()}${Math.random().toString(36).slice(2, 7)}@test.dev`,
    passwordHash: 'x',
    ...fields,
  });
}

export async function tokenFor(user) {
  const jwt = (await import('jsonwebtoken')).default;
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, { expiresIn: '1h' });
}
