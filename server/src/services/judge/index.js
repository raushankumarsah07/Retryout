import { env } from '../../config/env.js';
import { createJudge0Client } from './judge0.js';

/**
 * Code execution provider. User code only ever runs on the remote Judge0 sandbox,
 * never on this server. Swap providers through JUDGE_PROVIDER in server/.env.
 */
export function createJudgeProvider(config = env) {
  const languageIds = {
    cpp: config.JUDGE0_LANG_CPP,
    java: config.JUDGE0_LANG_JAVA,
    python: config.JUDGE0_LANG_PYTHON,
    javascript: config.JUDGE0_LANG_JAVASCRIPT,
  };

  let name = config.JUDGE_PROVIDER;
  let client;
  if (name === 'judge0-rapidapi' && config.JUDGE0_RAPIDAPI_KEY) {
    client = createJudge0Client({
      baseUrl: `https://${config.JUDGE0_RAPIDAPI_HOST}`,
      headers: { 'X-RapidAPI-Key': config.JUDGE0_RAPIDAPI_KEY, 'X-RapidAPI-Host': config.JUDGE0_RAPIDAPI_HOST },
    });
  } else if (name === 'judge0-custom') {
    client = createJudge0Client({
      baseUrl: config.JUDGE0_URL,
      headers: config.JUDGE0_AUTH_TOKEN ? { 'X-Auth-Token': config.JUDGE0_AUTH_TOKEN } : {},
    });
  } else {
    if (name === 'judge0-rapidapi' && !config.isTest) {
      console.warn('[judge] JUDGE_PROVIDER=judge0-rapidapi but JUDGE0_RAPIDAPI_KEY is empty, using the public Judge0 CE instance.');
    }
    name = 'judge0-ce';
    client = createJudge0Client({ baseUrl: config.JUDGE0_URL || 'https://ce.judge0.com' });
  }

  return {
    name,
    live: true,
    async execute({ language, source, stdin, cpuTimeLimit, wallTimeLimit }) {
      const languageId = languageIds[language];
      if (!languageId) throw new Error(`No Judge0 language id configured for ${language}`);
      return client.execute({ languageId, source, stdin, cpuTimeLimit, wallTimeLimit });
    },
  };
}
