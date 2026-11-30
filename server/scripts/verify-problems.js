#!/usr/bin/env node
// Verifies every seed problem: builds its tests from the reference solution, then runs the
// official C++/Java/Python/JavaScript solutions (and optionally the starter code).
//
//   npm run verify:problems                     -> local toolchains (g++, javac, python3, node)
//   npm run verify:problems -- --judge0         -> the configured Judge0 (uses your quota!)
//   npm run verify:problems -- --only slug-a,slug-b --langs cpp,python --starters
//   npm run verify:problems -- --community      -> the solutions shared in the seeded community
import { COMMUNITY_SOLUTIONS } from '../src/seed/communityContent.js';
import { loadProblemModules, buildProblem } from '../src/seed/problemCatalog.js';
import { runTests } from '../src/services/judge/runner.js';
import { createLocalJudge } from './lib/local-judge.js';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean) : null;
};

const useJudge0 = flag('judge0');
const checkStarters = flag('starters');
const checkCommunity = flag('community');
const only = option('only');
const langs = option('langs') ?? ['cpp', 'java', 'python', 'javascript'];

const communityBySlug = new Map();
for (const s of COMMUNITY_SOLUTIONS) communityBySlug.set(s.problem, [...(communityBySlug.get(s.problem) || []), s]);

const color = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);
const green = (s) => color(32, s);
const red = (s) => color(31, s);
const dim = (s) => color(2, s);

async function main() {
  let judge;
  if (useJudge0) {
    const { createJudgeProvider } = await import('../src/services/judge/index.js');
    judge = createJudgeProvider();
    console.log(`Running on ${judge.name}. Each problem x language uses one submission.\n`);
  } else {
    judge = createLocalJudge();
    const what = checkCommunity ? 'community solutions' : 'official solutions';
    console.log(`Running ${what} locally (dev check only; the app itself runs code on Judge0).\n`);
  }

  const modules = await loadProblemModules(only ?? (checkCommunity ? [...communityBySlug.keys()] : null));
  if (!modules.length) {
    console.log('No problems matched.');
    return;
  }
  let failures = 0;
  const slugs = new Set();

  for (const [i, mod] of modules.entries()) {
    let problem;
    try {
      problem = buildProblem(mod, i + 1);
      if (slugs.has(problem.slug)) throw new Error(`duplicate slug ${problem.slug}`);
      slugs.add(problem.slug);
    } catch (err) {
      failures += 1;
      console.log(`${red('x')} ${mod.file}: ${err.message}`);
      continue;
    }
    const hiddenCount = problem.testCases.filter((t) => t.isHidden).length;
    const jobs = [];
    if (checkCommunity) {
      for (const s of communityBySlug.get(problem.slug) || []) {
        jobs.push({ language: s.language, code: s.code, expect: ['Accepted'], kind: 'community', label: `${s.language}(${s.author})` });
      }
    } else {
      for (const language of langs) {
        jobs.push({ language, code: problem.solutionCode[language], expect: ['Accepted'], kind: 'solution' });
        if (checkStarters) jobs.push({ language, code: problem.starterCode[language], expect: ['Wrong Answer'], kind: 'starter' });
      }
    }

    const runJob = async (job) => {
      try {
        const r = await runTests({
          judge,
          language: job.language,
          code: job.code,
          signature: problem.signature,
          compareMode: problem.compareMode,
          tests: problem.testCases,
          timeLimit: problem.timeLimit,
        });
        return { job, r };
      } catch (err) {
        return { job, err };
      }
    };

    const results = [];
    if (useJudge0) {
      for (const job of jobs) results.push(await runJob(job));
    } else {
      results.push(...(await Promise.all(jobs.map(runJob))));
    }

    const parts = [];
    let problemOk = true;
    let stdinBytes = 0;
    let outputBytes = 0;
    for (const { job, r, err } of results) {
      const tag = job.label || (job.kind === 'starter' ? `${job.language}(starter)` : job.language);
      if (err) {
        problemOk = false;
        parts.push(red(`${tag}: ${err.message}`));
        continue;
      }
      stdinBytes = Math.max(stdinBytes, r.stdinBytes);
      outputBytes = Math.max(outputBytes, r.tests.reduce((sum, t) => sum + (t.output?.length ?? 0), 0));
      if (job.expect.includes(r.verdict)) {
        parts.push(green(tag) + dim(job.kind === 'starter' ? '' : ` ${r.runtime}ms${r.processTime != null ? `/${r.processTime}ms` : ''}`));
      } else {
        problemOk = false;
        const t = r.tests[r.failedIndex];
        const detail = t
          ? `test #${t.index + 1}${t.label ? ` (${t.label})` : ''}: expected ${String(t.expected).slice(0, 200)} got ${String(t.output).slice(0, 200)}`
          : '';
        parts.push(red(`${tag}: ${r.verdict} ${r.passedCount}/${r.totalCount} ${detail}`));
        const msg = r.compileOutput || r.errorMessage;
        if (msg) parts.push(red(`\n      ${msg.split('\n').slice(0, 12).join('\n      ')}`));
      }
    }
    if (!problemOk) failures += 1;
    const kb = (n) => Math.round(n / 1024);
    const tooBig = stdinBytes > 200_000 || outputBytes > 200_000;
    const sizeText = ` stdin ${kb(stdinBytes)}KB, output ${kb(outputBytes)}KB`;
    const size = tooBig ? red(`${sizeText} (too big: keep both under 200KB)`) : dim(sizeText);
    console.log(
      `${problemOk ? green('ok') : red('x ')} ${problem.slug} ${dim(`[${problem.difficulty}, ${hiddenCount} hidden]`)}${size}  ${parts.join('  ')}`,
    );
    if (tooBig && problemOk) failures += 1;
  }

  judge.cleanup?.();
  console.log(failures ? red(`\n${failures} problem(s) need attention.`) : green(`\nAll ${modules.length} problem(s) verified.`));
  process.exitCode = failures ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
