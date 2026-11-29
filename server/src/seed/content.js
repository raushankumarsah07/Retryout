import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { Problem } from '../models/Problem.js';
import { loadAptitudeQuestions } from './aptitudeCatalog.js';
import { buildProblem, loadProblemModules } from './problemCatalog.js';

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Upsert every seed problem by slug. Live stats (submissions, solvers) are never overwritten. */
export async function seedProblems() {
  const modules = await loadProblemModules();
  let created = 0;
  let updated = 0;
  for (const [index, mod] of modules.entries()) {
    const doc = buildProblem(mod, index + 1);
    const result = await Problem.updateOne(
      { slug: doc.slug },
      { $set: doc, $setOnInsert: { stats: { submissions: 0, accepted: 0, solvers: 0 } } },
      { upsert: true, runValidators: true },
    );
    if (result.upsertedCount) created += 1;
    else updated += 1;
  }
  return { total: modules.length, created, updated };
}

/** Upsert every seed aptitude question by a stable key; removes seeded questions that no longer exist. */
export async function seedAptitude() {
  const questions = await loadAptitudeQuestions();
  const perTopic = new Map();
  const keys = [];
  let created = 0;
  let updated = 0;
  for (const q of questions) {
    const n = (perTopic.get(q.topic) || 0) + 1;
    perTopic.set(q.topic, n);
    const seedKey = q.key || `${slugify(q.topic)}-${n}`;
    keys.push(seedKey);
    const { key: _key, ...doc } = q;
    const result = await AptitudeQuestion.updateOne(
      { seedKey },
      { $set: { ...doc, seedKey }, $setOnInsert: { stats: { attempts: 0, correct: 0 } } },
      { upsert: true, runValidators: true },
    );
    if (result.upsertedCount) created += 1;
    else updated += 1;
  }
  const removed = await AptitudeQuestion.deleteMany({ seedKey: { $exists: true, $nin: keys } });
  return { total: questions.length, created, updated, removed: removed.deletedCount };
}
