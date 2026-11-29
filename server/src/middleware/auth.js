import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { forbidden, unauthorized } from '../utils/httpError.js';

export const COOKIE_NAME = 'retryout_token';

function baseCookieOptions() {
  return { httpOnly: true, secure: env.cookieSecure, sameSite: env.COOKIE_SAMESITE, path: '/' };
}

export function issueAuthCookie(res, user) {
  const token = jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
  const { exp } = jwt.decode(token);
  res.cookie(COOKIE_NAME, token, { ...baseCookieOptions(), maxAge: exp * 1000 - Date.now() });
  return token;
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, baseCookieOptions());
}

function readToken(req) {
  const fromCookie = req.cookies?.[COOKIE_NAME];
  if (fromCookie) return fromCookie;
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

/** Attaches req.user when a valid token is present. Never fails the request. */
export async function attachUser(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (user && !user.isBanned) req.user = user;
  } catch {
    // Expired or tampered token: treat as logged out.
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'admin') return next(forbidden('Admins only.'));
  next();
}

/**
 * Lightweight CSRF defence: browsers cannot attach custom headers to cross-site
 * requests without a CORS preflight, and CORS only allows our own client origin.
 */
export function requireAjaxHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') === 'XMLHttpRequest') return next();
  return next(forbidden('Missing X-Requested-With header.'));
}
