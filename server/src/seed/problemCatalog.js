// Loads the original seed problems in ./problems and turns them into Problem documents.
// Expected outputs are always computed by each problem's reference solution, so a
// typo in a hand-written test can never ship. scripts/verify-problems.js then runs the
// official C++/Java/Python/JavaScript solutions against every test.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COMPANIES, DIFFICULTIES, DSA_TOPICS, LANGUAGE_IDS } from '../utils/constants.js';
import { canonical, describeArgs, formatInput, starterCodeFor, TYPES, validateArgs } from '../services/codegen/index.js';
import { hashString, makeKit, mulberry32 } from './testkit.js';

const PROBLEMS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'problems');

export async function loadProblemModules(only = null) {
  const files = fs
    .readdirSync(PROBLEMS_DIR)
    .filter((f) => f.endsWith('.js') && !f.startsWith('_'))
    .filter((f) => !only?.length || only.includes(f.slice(0, -3)))
    .sort();
  const modules = [];
  for (const file of files) {
    const mod = (await import(pathToFileURL(path.join(PROBLEMS_DIR, file)).href)).default;
    if (!mod || typeof mod !== 'object') throw new Error(`${file}: missing default export`);
    modules.push({ ...mod, file });
  }
  return modules.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.slug.localeCompare(b.slug));
}

const clone = (v) => structuredClone(v);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function checkShape(mod) {
  const where = mod.file || mod.slug;
  assert(mod.title && mod.slug && mod.description, `${where}: title, slug and description are required`);
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(mod.slug), `${where}: slug must be kebab-case`);
  assert(mod.file ? mod.file === `${mod.slug}.js` : true, `${where}: file name must be <slug>.js`);
  assert(DIFFICULTIES.includes(mod.difficulty), `${where}: bad difficulty ${mod.difficulty}`);
  assert(mod.topics?.length && mod.topics.every((t) => DSA_TOPICS.includes(t)), `${where}: topics must come from DSA_TOPICS`);
  assert((mod.companyTags ?? []).every((c) => COMPANIES.includes(c)), `${where}: companyTags must come from COMPANIES`);
  const sig = mod.signature;
  assert(sig?.functionName && /^[a-zA-Z_]\w*$/.test(sig.functionName), `${where}: signature.functionName is invalid`);
  assert(Array.isArray(sig.params) && sig.params.length > 0, `${where}: signature.params required`);
  for (const p of sig.params) assert(TYPES.includes(p.type) && /^[a-zA-Z_]\w*$/.test(p.name), `${where}: bad param ${JSON.stringify(p)}`);
  assert(TYPES.includes(sig.returnType), `${where}: bad returnType`);
  assert(['exact', 'unordered', 'unordered-deep', undefined].includes(mod.compareMode), `${where}: bad compareMode`);
  assert(typeof mod.reference === 'function', `${where}: reference(...) is required`);
  assert(typeof mod.tests === 'function', `${where}: tests(kit) is required`);
  assert(mod.examples?.length >= 2, `${where}: at least 2 examples`);
  assert(mod.hints?.length >= 2, `${where}: at least 2 hints`);
  assert(mod.solution, `${where}: solution (markdown editorial) is required`);
  for (const lang of LANGUAGE_IDS) assert(mod.solutionCode?.[lang], `${where}: solutionCode.${lang} is required`);
}

/** Build the Problem document (plain object) for a seed module. */
export function buildProblem(mod, order = 0) {
  checkShape(mod);
  const sig = mod.signature;
  const where = mod.slug;
  const compareMode = mod.compareMode ?? 'exact';

  const examples = mod.examples.map((ex, i) => {
    const err = validateArgs(sig, ex.args);
    assert(!err, `${where}: example ${i + 1}: ${err}`);
    const out = canonical(mod.reference(...clone(ex.args)));
    if (ex.output !== undefined) {
      assert(
        canonical(ex.output) === out || compareMode !== 'exact',
        `${where}: example ${i + 1} says ${canonical(ex.output)} but the reference returns ${out}`,
      );
    }
    return { args: ex.args, output: out, explanation: ex.explanation ?? '' };
  });

  const kit = makeKit(mulberry32(hashString(mod.slug)));
  const hidden = mod.tests(kit).map((t, i) => {
    const err = validateArgs(sig, t.args);
    assert(!err, `${where}: hidden test ${i + 1}: ${err}`);
    return { args: t.args, label: t.label ?? '', output: canonical(mod.reference(...clone(t.args))) };
  });
  assert(hidden.length >= 6, `${where}: at least 6 hidden tests`);

  return {
    title: mod.title,
    slug: mod.slug,
    type: 'dsa',
    description: mod.description.trim(),
    difficulty: mod.difficulty,
    topic: mod.topics,
    companyTags: mod.companyTags ?? [],
    constraints: (mod.constraints ?? '').trim(),
    examples: examples.map((ex) => ({ input: describeArgs(sig, ex.args), output: ex.output, explanation: ex.explanation })),
    testCases: [
      ...examples.map((ex, i) => ({ input: formatInput(ex.args), expected: ex.output, isHidden: false, label: `Example ${i + 1}` })),
      ...hidden.map((t) => ({ input: formatInput(t.args), expected: t.output, isHidden: true, label: t.label })),
    ],
    signature: sig,
    compareMode,
    starterCode: starterCodeFor(sig),
    hints: mod.hints,
    solution: mod.solution.trim(),
    solutionCode: Object.fromEntries(LANGUAGE_IDS.map((l) => [l, `${mod.solutionCode[l].trim()}\n`])),
    timeLimit: mod.timeLimit ?? 2,
    order: mod.order ?? order,
    isPublished: true,
  };
}
