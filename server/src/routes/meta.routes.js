import { Router } from 'express';
import { env } from '../config/env.js';
import {
  APTITUDE_TOPICS,
  BADGES,
  COMMUNITY_TAGS,
  COMPANIES,
  DIFFICULTIES,
  DSA_TOPICS,
  LANGUAGES,
  LEVELS,
  RESILIENCE_RULES,
  XP_RULES,
} from '../utils/constants.js';

const router = Router();

router.get('/', (req, res) => {
  const ai = req.app.locals.ai;
  const judge = req.app.locals.judge;
  res.json({
    topics: DSA_TOPICS,
    aptitudeTopics: APTITUDE_TOPICS,
    companies: COMPANIES,
    difficulties: DIFFICULTIES,
    languages: LANGUAGES,
    badges: BADGES,
    levels: LEVELS,
    communityTags: COMMUNITY_TAGS,
    xpRules: XP_RULES,
    resilienceRules: RESILIENCE_RULES,
    features: {
      googleClientId: env.GOOGLE_CLIENT_ID || null,
      ai: { provider: ai?.name || 'offline', live: Boolean(ai?.live) },
      judge: { provider: judge?.name || 'none' },
      demo: env.showDemoLogin ? { email: env.DEMO_EMAIL, password: env.DEMO_PASSWORD } : null,
    },
  });
});

export default router;
