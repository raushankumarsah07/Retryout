import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const userOrIpKey = (req) => (req.user ? `user:${req.user._id}` : ipKeyGenerator(req.ip));

function limiter({ windowMs, limit, message, byUser = false, skipFailedRequests = false }) {
  return rateLimit({
    windowMs,
    limit,
    skipFailedRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: byUser ? userOrIpKey : undefined,
    message: { error: message },
  });
}

export const apiLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 400,
  message: 'Too many requests. Slow down a little and retry.',
});

export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.RATE_LIMIT_AUTH_PER_15_MIN,
  message: 'Too many sign-in attempts. Take a breath and retry in a few minutes.',
});

export const runLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.RATE_LIMIT_RUN_PER_MIN,
  byUser: true,
  message: 'You are running code very fast! Wait a few seconds and retry.',
});

export const submitLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.RATE_LIMIT_SUBMIT_PER_MIN,
  byUser: true,
  message: 'Too many submissions in a minute. Review your code, then retry.',
});

export const answerLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 60,
  byUser: true,
  message: 'That is a lot of answers in a minute! Slow down and read the next one carefully.',
});

export const testLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 10,
  byUser: true,
  message: 'Too many test actions in a minute. Wait a few seconds and retry.',
});

export const chatLimiter = limiter({
  windowMs: 10 * 60 * 1000,
  limit: env.isTest ? 10000 : env.RATE_LIMIT_CHAT_PER_10_MIN,
  byUser: true,
  message: 'Retry Buddy needs a short break. Try again in a few minutes.',
});

export const postLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 8,
  byUser: true,
  skipFailedRequests: true, // a rejected post (validation error, locked thread) does not use up a slot
  message: 'You are posting very fast. Take a breath and post again in a minute.',
});

export const voteLimiter = limiter({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 90,
  byUser: true,
  message: 'Easy on the votes! Try again in a minute.',
});
