import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export const DEMO_DOMAIN = 'demo.retryout.dev';

/**
 * Fictional students used to make the demo feel alive. `persona` drives the simulated
 * practice history (see demoActivity.js): how often they practise and how often they fail.
 */
export const DEMO_CAST = [
  {
    key: 'demo',
    name: 'Riya Verma',
    email: () => env.DEMO_EMAIL,
    college: 'Sunrise Institute of Technology',
    bio: 'Final-year CSE. Failed my first 20 submissions here, now I collect comebacks.',
    avatar: 'preset:aurora',
    persona: { activeDays: 26, dailyLoad: [1, 3], skill: 0.5, streakDays: 9 },
  },
  {
    key: 'aarav',
    name: 'Aarav Mehta',
    college: 'Lakeside College of Engineering',
    bio: 'Graphs > everything. Currently fighting DP.',
    avatar: 'preset:ocean',
    persona: { activeDays: 34, dailyLoad: [2, 4], skill: 0.7, streakDays: 14 },
  },
  {
    key: 'diya',
    name: 'Diya Nair',
    college: 'Northfield Institute of Technology',
    bio: 'Aptitude nerd. Ask me about trains crossing platforms.',
    avatar: 'preset:candy',
    persona: { activeDays: 30, dailyLoad: [2, 3], skill: 0.65, streakDays: 11 },
  },
  {
    key: 'ishaan',
    name: 'Ishaan Gupta',
    college: 'City Engineering College',
    bio: 'Wrong Answer is just Accepted with extra steps.',
    avatar: 'preset:ember',
    persona: { activeDays: 22, dailyLoad: [1, 3], skill: 0.4, streakDays: 5 },
  },
  {
    key: 'ananya',
    name: 'Ananya Rao',
    college: 'Greenvalley University',
    bio: 'Preparing for product companies. Retry count: high, morale: higher.',
    avatar: 'preset:forest',
    persona: { activeDays: 28, dailyLoad: [2, 4], skill: 0.6, streakDays: 7 },
  },
  {
    key: 'vikram',
    name: 'Vikram Iyer',
    college: 'Sunrise Institute of Technology',
    bio: 'Java main. Learning to love recursion.',
    avatar: 'preset:midnight',
    persona: { activeDays: 16, dailyLoad: [1, 2], skill: 0.45, streakDays: 3 },
  },
  {
    key: 'sneha',
    name: 'Sneha Kulkarni',
    college: 'Lakeside College of Engineering',
    bio: 'Mass-recruiter prep: TCS, Infosys, Wipro. One topic a day.',
    avatar: 'preset:sunset',
    persona: { activeDays: 20, dailyLoad: [1, 3], skill: 0.55, streakDays: 4 },
  },
  {
    key: 'rohan',
    name: 'Rohan Das',
    college: 'City Engineering College',
    bio: 'Second year, starting early. Every failure is a data point.',
    avatar: 'preset:lime',
    persona: { activeDays: 12, dailyLoad: [1, 2], skill: 0.35, streakDays: 2 },
  },
  {
    key: 'meera',
    name: 'Meera Joshi',
    college: 'Northfield Institute of Technology',
    bio: 'Competitive programmer turned placement mentor.',
    avatar: 'preset:aurora',
    persona: { activeDays: 32, dailyLoad: [2, 5], skill: 0.8, streakDays: 18 },
  },
  {
    key: 'kunal',
    name: 'Kunal Bose',
    college: 'Greenvalley University',
    bio: 'Off-campus warrior. Retry stories are my fuel.',
    avatar: 'preset:ocean',
    persona: { activeDays: 10, dailyLoad: [1, 2], skill: 0.5, streakDays: 1 },
  },
];

export const demoEmail = (member) => (typeof member.email === 'function' ? member.email() : `${member.key}@${DEMO_DOMAIN}`);

export function demoEmails() {
  return DEMO_CAST.map(demoEmail);
}

/** Create (or promote) the admin account from ADMIN_* env vars. Never overwrites an existing password. */
export async function ensureAdmin() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return { user: existing, created: false };
  }
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
  const user = await User.create({
    name: env.ADMIN_NAME,
    email,
    passwordHash,
    role: 'admin',
    college: 'Retryout HQ',
    bio: 'Keeping the problem library fresh.',
    avatar: 'preset:midnight',
  });
  return { user, created: true };
}

/** Recreate the demo cast from scratch (their old activity must be removed first). */
export async function createDemoUsers() {
  const passwordHash = await bcrypt.hash(env.DEMO_PASSWORD, 12);
  const users = [];
  for (const member of DEMO_CAST) {
    const user = await User.create({
      name: member.name,
      email: demoEmail(member).toLowerCase(),
      passwordHash,
      college: member.college,
      bio: member.bio,
      avatar: member.avatar,
    });
    users.push({ member, user });
  }
  return users;
}
