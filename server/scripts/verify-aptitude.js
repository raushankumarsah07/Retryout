#!/usr/bin/env node
// Verifies every aptitude seed question in src/seed/aptitude/: the same validation the seeder uses,
// that verify() (which recomputes the answer from first principles) agrees with correctAnswer, and
// that no two options of a question are numerically equal (e.g. "0.5" and "1/2").
//
//   node scripts/verify-aptitude.js
import { loadAptitudeFiles, loadAptitudeQuestions, validateAptitudeQuestion } from '../src/seed/aptitudeCatalog.js';
import { APTITUDE_TOPICS, DIFFICULTIES } from '../src/utils/constants.js';

const color = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);
const green = (s) => color(32, s);
const red = (s) => color(31, s);
const dim = (s) => color(2, s);

// 'Time & Work' -> 'time-and-work.js'
const topicFile = (topic) => `${topic.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.js`;

const TIME_UNITS = { hour: 3600, hours: 3600, minute: 60, minutes: 60, second: 1, seconds: 1 };
const NUMBER = String.raw`-?\d[\d,]*(?:\.\d+)?`;
const RATIO = /^\d+(?:\.\d+)?(?: ?: ?\d+(?:\.\d+)?)+$/;
const DURATION = /^(?:\d+(?:\.\d+)? ?(?:hours?|minutes?|seconds?) ?)+$/;
const QUANTITY = new RegExp(String.raw`^(₹)? ?(${NUMBER})(?: ?/ ?(${NUMBER}))?(?: ?(%|[A-Za-z][A-Za-z ./]*))?$`);
const toNumber = (s) => Number(s.replace(/,/g, ''));

/** Comparable value of an option such as "₹1,250", "3/8", "12.5%", "40 km/h", "3 : 2" or "4 hours 48 minutes"; null if not numeric. */
function numericValue(option) {
  const text = option.trim().replace(/\s+/g, ' ');
  if (RATIO.test(text)) {
    const parts = text.split(':').map(Number);
    const sum = parts.reduce((a, b) => a + b, 0);
    return sum > 0 ? { kind: `ratio of ${parts.length}`, values: parts.map((p) => p / sum) } : null;
  }
  if (DURATION.test(text)) {
    const seconds = [...text.matchAll(/(\d+(?:\.\d+)?) ?([a-z]+)/g)].reduce((sum, [, n, unit]) => sum + Number(n) * TIME_UNITS[unit], 0);
    return { kind: 'time', values: [seconds] };
  }
  const m = text.match(QUANTITY);
  if (!m) return null;
  let value = toNumber(m[2]);
  if (m[3] !== undefined) value /= toNumber(m[3]);
  let unit = (m[4] ?? '').trim().toLowerCase();
  if (unit === '%') {
    value /= 100;
    unit = '';
  }
  return Number.isFinite(value) ? { kind: `${m[1] ?? ''}${unit}`, values: [value] } : null;
}

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

function numericallyEqualOptions(options) {
  const parsed = options.map(numericValue);
  const clashes = [];
  for (let i = 0; i < options.length; i += 1) {
    for (let j = i + 1; j < options.length; j += 1) {
      const [a, b] = [parsed[i], parsed[j]];
      if (a && b && a.kind === b.kind && a.values.every((v, k) => close(v, b.values[k]))) {
        clashes.push(`${JSON.stringify(options[i])} = ${JSON.stringify(options[j])}`);
      }
    }
  }
  return clashes;
}

// verify() must compute the answer; a function that only returns a literal defeats the purpose.
const LITERAL = String.raw`(?:'[^']*'|"[^"]*"|\x60[^\x60$]*\x60|-?\d+(?:\.\d+)?)`;
const LITERAL_ONLY = new RegExp(
  String.raw`^(?:async )?(?:function ?\w* ?|\w+ ?)?\( ?\) ?(?:=> ?)?(?:${LITERAL}|\{ ?return ${LITERAL} ?;? ?\})$`,
);

function checkQuestion(q, where) {
  validateAptitudeQuestion(q, where);
  const problems = [];
  if (LITERAL_ONLY.test(q.verify.toString().replace(/\s+/g, ' ').trim())) problems.push('verify() returns a literal instead of computing the answer');
  let result;
  try {
    result = q.verify();
  } catch (err) {
    return [...problems, `verify() threw: ${err.message}`];
  }
  if (q.type === 'mcq') {
    if (typeof result !== 'string') problems.push(`verify() must return the option text, got ${JSON.stringify(result)}`);
    else if (result !== q.correctAnswer) {
      problems.push(
        `verify() returned ${JSON.stringify(result)}${q.options.includes(result) ? '' : ' (not an option)'} but correctAnswer is ${JSON.stringify(q.correctAnswer)}`,
      );
    }
    for (const clash of numericallyEqualOptions(q.options)) problems.push(`options are numerically equal: ${clash}`);
  } else if (typeof result !== 'number' || !Number.isFinite(result)) {
    problems.push(`verify() must return a finite number, got ${JSON.stringify(result)}`);
  } else if (!(Math.abs(result - Number(q.correctAnswer)) < 1e-6)) {
    problems.push(`verify() returned ${result} but correctAnswer is ${q.correctAnswer}`);
  }
  return problems;
}

async function main() {
  const files = await loadAptitudeFiles();
  const byTopic = new Map(APTITUDE_TOPICS.map((t) => [t, Object.fromEntries(DIFFICULTIES.map((d) => [d, 0]))]));
  const byDifficulty = Object.fromEntries(DIFFICULTIES.map((d) => [d, 0]));
  const byType = { mcq: 0, numeric: 0 };
  const seenText = new Map();
  let total = 0;
  let failures = 0;

  for (const { file, questions } of files) {
    questions.forEach((q, index) => {
      total += 1;
      const where = `${file} question[${index}]`;
      let problems;
      try {
        problems = checkQuestion(q, where);
      } catch (err) {
        problems = [err.message.startsWith(where) ? err.message.slice(where.length + 2) : err.message];
      }
      if (!problems.length) {
        if (topicFile(q.topic) !== file) problems.push(`topic ${JSON.stringify(q.topic)} belongs in ${topicFile(q.topic)}`);
        const key = q.question.trim().toLowerCase();
        if (seenText.has(key)) problems.push(`same question text as ${seenText.get(key)}`);
        seenText.set(key, where);
      }
      if (problems.length) {
        failures += 1;
        console.log(`${red('FAIL')} ${where}: ${problems.join('; ')}`);
        return;
      }
      byTopic.get(q.topic)[q.difficulty] += 1;
      byDifficulty[q.difficulty] += 1;
      byType[q.type] += 1;
      const answer = q.type === 'mcq' ? q.correctAnswer : `${q.correctAnswer} (numeric)`;
      console.log(`${green('ok  ')} ${where} ${dim(`[${q.difficulty}, ${q.timeLimit}s]`)} -> ${answer}`);
    });
  }

  if (!failures) {
    try {
      const docs = await loadAptitudeQuestions();
      const orderOk = docs.every((d, i) => d.order === i + 1 && !('verify' in d));
      if (docs.length !== total || !orderOk) throw new Error('loadAptitudeQuestions() returned unexpected documents');
    } catch (err) {
      failures += 1;
      console.log(`${red('FAIL')} loadAptitudeQuestions(): ${err.message}`);
    }
  }

  console.log('\nBy topic:');
  for (const [topic, counts] of byTopic) {
    const n = Object.values(counts).reduce((a, b) => a + b, 0);
    console.log(`  ${topic.padEnd(22)} ${String(n).padStart(3)}  ${dim(DIFFICULTIES.map((d) => `${d} ${counts[d]}`).join(', '))}`);
  }
  console.log(`By difficulty: ${DIFFICULTIES.map((d) => `${d} ${byDifficulty[d]}`).join(', ')}`);
  console.log(`By type: mcq ${byType.mcq}, numeric ${byType.numeric}`);
  console.log(failures ? red(`\n${failures} of ${total} question(s) need attention.`) : green(`\nAll ${total} aptitude question(s) verified.`));
  process.exitCode = failures ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
