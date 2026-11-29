import crypto from 'node:crypto';
import * as cpp from './langs/cpp.js';
import * as java from './langs/java.js';
import * as python from './langs/python.js';
import * as javascript from './langs/javascript.js';

export { encodeStdin } from './encode.js';
export * from './types.js';

const GENERATORS = { cpp, java, python, javascript };

// Interpreted / JIT languages get a larger time budget, like most online judges.
const RUNTIME = {
  cpp: { timeFactor: 1, startup: 0.5 },
  java: { timeFactor: 2, startup: 1.5 },
  python: { timeFactor: 3, startup: 1.5 },
  javascript: { timeFactor: 2, startup: 1 },
};

const MAX_ERROR_CHARS = 6000;
const MAX_STDOUT_CHARS = 2000;

export const SUPPORTED_LANGUAGES = Object.keys(GENERATORS);

/** Starter code for every language, generated from the function signature. */
export function starterCodeFor(signature) {
  return Object.fromEntries(SUPPORTED_LANGUAGES.map((lang) => [lang, GENERATORS[lang].starter(signature)]));
}

/** Wrap the student's code with the stdin/stdout driver for one language. */
export function buildProgram(language, signature, code) {
  const gen = GENERATORS[language];
  if (!gen) throw new Error(`Unsupported language: ${language}`);
  return gen.build(signature, code);
}

/** Time budget for a whole batch (all test cases run in a single process). */
export function timeLimitsFor(language, baseSeconds = 2) {
  const { timeFactor, startup } = RUNTIME[language] ?? RUNTIME.python;
  const cpu = Math.min(20, Math.round((baseSeconds * timeFactor + startup) * 10) / 10);
  return { cpuTimeLimit: cpu, wallTimeLimit: Math.min(30, cpu * 2 + 2) };
}

export const makeNonce = () => crypto.randomInt(100_000_000, 999_999_999);

const DRIVER_HINTS = {
  cpp: (fn) => `keep "class Solution" with the method "${fn}" and its original parameter types, and don't write your own main()`,
  java: (fn) => `keep "class Solution" with the method "${fn}" and its original parameter types, and don't add your own main()`,
  python: (fn) => `keep "class Solution" with the method "${fn}(self, ...)" and its original parameters`,
  javascript: (fn) => `keep the function "${fn}" with its original parameters`,
};

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max)}\n... (output truncated)` : text);

/** Make compiler/runtime errors point at the student's own line numbers. */
export function cleanErrorOutput(language, text, meta, signature) {
  const gen = GENERATORS[language];
  if (!text || !gen) return '';
  const { text: cleaned, driverFault } = gen.cleanError(String(text), meta);
  let out = cleaned;
  if (driverFault) {
    out =
      'Heads-up: this error comes from the judge wrapper, not from your lines. It usually means a missing ' +
      `closing bracket or brace, or a changed signature. Please ${DRIVER_HINTS[language](signature.functionName)}.\n\n${out}`;
  }
  return truncate(out, MAX_ERROR_CHARS);
}

const finalize = (lines) => truncate(lines.join('\n').replace(/\n+$/, ''), MAX_STDOUT_CHARS);

/**
 * Split the program's stdout into per-test results.
 * Each test prints "__RO<nonce>_S_<t>" before running the student's function and
 * "__RO<nonce>_R_<t>_<ms>_<json>" afterwards; anything in between is the student's own output.
 */
export function parseDriverOutput(stdout, nonce, total) {
  const tests = Array.from({ length: total }, () => ({ started: false, finished: false, ms: null, value: null, stdout: '' }));
  const start = `__RO${nonce}_S_`;
  const done = `__RO${nonce}_R_`;
  const preamble = [];
  let current = -1;
  let buf = [];
  for (const line of String(stdout ?? '').split('\n')) {
    if (line.startsWith(start)) {
      const t = Number(line.slice(start.length));
      if (Number.isInteger(t) && t >= 0 && t < total) {
        tests[t].started = true;
        current = t;
        buf = [];
      }
      continue;
    }
    if (line.startsWith(done)) {
      const m = line.slice(done.length).match(/^(\d+)_([\d.]+)_(.*)$/);
      if (m) {
        const t = Number(m[1]);
        if (t < total && tests[t].started) {
          tests[t].finished = true;
          tests[t].ms = Number(m[2]);
          tests[t].value = m[3];
          tests[t].stdout = finalize(buf);
        }
      }
      current = -1;
      buf = [];
      continue;
    }
    if (current >= 0) buf.push(line);
    else preamble.push(line);
  }
  if (current >= 0) tests[current].stdout = finalize(buf);
  return { tests, preamble: finalize(preamble.filter((l, i) => i > 0 || l !== '')) };
}
