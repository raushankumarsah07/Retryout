// Loads the original aptitude questions in ./aptitude (one file per topic, each exporting an
// array of questions) and turns them into AptitudeQuestion documents. Every seed question carries
// a verify() that recomputes its answer from first principles; scripts/verify-aptitude.js checks
// those answers against correctAnswer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { APTITUDE_TOPICS, COMPANIES, DIFFICULTIES } from '../utils/constants.js';

export const APTITUDE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'aptitude');

const QUESTION_TYPES = ['mcq', 'numeric'];
const FIELDS = new Set([
  'question',
  'type',
  'options',
  'correctAnswer',
  'explanation',
  'shortcut',
  'topic',
  'difficulty',
  'timeLimit',
  'companyTags',
  'verify',
]);
// Numeric answers are plain numbers: an integer or at most 2 decimals ("42", "12.5", "-3.75").
const PLAIN_NUMBER = /^-?\d+(\.\d{1,2})?$/;

const isText = (value) => typeof value === 'string' && value.trim().length > 0;

/** Imports every topic file (sorted by file name) and returns [{ file, questions }] with verify() intact. */
export async function loadAptitudeFiles() {
  const files = fs
    .readdirSync(APTITUDE_DIR)
    .filter((f) => f.endsWith('.js'))
    .sort();
  const result = [];
  for (const file of files) {
    const questions = (await import(pathToFileURL(path.join(APTITUDE_DIR, file)).href)).default;
    if (!Array.isArray(questions)) throw new Error(`aptitude/${file}: the default export must be an array of questions`);
    result.push({ file, questions });
  }
  return result;
}

/** Throws an Error prefixed with `where` when a seed question is malformed. */
export function validateAptitudeQuestion(q, where = 'aptitude question') {
  const fail = (message) => {
    throw new Error(`${where}: ${message}`);
  };
  if (!q || typeof q !== 'object' || Array.isArray(q)) fail('must be an object');
  const unknown = Object.keys(q).filter((key) => !FIELDS.has(key));
  if (unknown.length) fail(`unknown field(s): ${unknown.join(', ')}`);

  if (!isText(q.question)) fail('question must be a non-empty string');
  if (!QUESTION_TYPES.includes(q.type)) fail(`type must be 'mcq' or 'numeric', got ${JSON.stringify(q.type)}`);
  if (!Array.isArray(q.options) || !q.options.every(isText)) fail('options must be an array of non-empty strings');
  if (!isText(q.correctAnswer)) fail('correctAnswer must be a non-empty string');
  if (q.type === 'mcq') {
    if (q.options.length !== 4) fail(`an mcq needs exactly 4 options, got ${q.options.length}`);
    if (new Set(q.options.map((o) => o.trim())).size !== q.options.length) fail('mcq options must be distinct');
    if (!q.options.includes(q.correctAnswer)) {
      fail(`correctAnswer ${JSON.stringify(q.correctAnswer)} is not one of the options`);
    }
  } else {
    if (q.options.length) fail('a numeric question must have options: []');
    if (!PLAIN_NUMBER.test(q.correctAnswer) || !Number.isFinite(Number(q.correctAnswer))) {
      fail(`numeric correctAnswer must be a plain number with at most 2 decimals, got ${JSON.stringify(q.correctAnswer)}`);
    }
  }
  if (!isText(q.explanation)) fail('explanation must be a non-empty string');
  if (!isText(q.shortcut)) fail('shortcut must be a non-empty string');
  if (!APTITUDE_TOPICS.includes(q.topic)) fail(`topic must be one of APTITUDE_TOPICS, got ${JSON.stringify(q.topic)}`);
  if (!DIFFICULTIES.includes(q.difficulty)) fail(`difficulty must be one of ${DIFFICULTIES.join(', ')}, got ${JSON.stringify(q.difficulty)}`);
  if (!Number.isInteger(q.timeLimit) || q.timeLimit < 20 || q.timeLimit > 300) {
    fail(`timeLimit must be a whole number of seconds between 20 and 300, got ${JSON.stringify(q.timeLimit)}`);
  }
  if (!Array.isArray(q.companyTags) || q.companyTags.length < 1 || q.companyTags.length > 3) {
    fail('companyTags must list 1 to 3 companies');
  }
  const unknownCompany = q.companyTags.find((c) => !COMPANIES.includes(c));
  if (unknownCompany !== undefined) fail(`companyTags: ${JSON.stringify(unknownCompany)} is not in COMPANIES`);
  if (new Set(q.companyTags).size !== q.companyTags.length) fail('companyTags must not repeat');
  if (typeof q.verify !== 'function') fail('verify() is required and must compute the answer from first principles');
}

/** Validated AptitudeQuestion documents (plain objects, no verify), ordered by file then array position. */
export async function loadAptitudeQuestions() {
  const questions = [];
  for (const { file, questions: list } of await loadAptitudeFiles()) {
    list.forEach((q, index) => {
      validateAptitudeQuestion(q, `aptitude/${file} question[${index}]`);
      questions.push({
        question: q.question.trim(),
        type: q.type,
        options: [...q.options],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation.trim(),
        shortcut: q.shortcut.trim(),
        topic: q.topic,
        difficulty: q.difficulty,
        timeLimit: q.timeLimit,
        companyTags: [...q.companyTags],
        order: questions.length + 1,
      });
    });
  }
  return questions;
}
