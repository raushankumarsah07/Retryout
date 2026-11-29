import { cleanErrorOutput, outputsMatch, parseDriverOutput } from '../codegen/index.js';

export const STATUS = {
  IN_QUEUE: 1,
  PROCESSING: 2,
  ACCEPTED: 3,
  TIME_LIMIT: 5,
  COMPILATION_ERROR: 6,
  INTERNAL_ERROR: 13,
  EXEC_FORMAT_ERROR: 14,
};

const SIGNAL_MESSAGES = {
  7: 'Segmentation fault (SIGSEGV): your code read or wrote memory it does not own. Check array indexes, null pointers and very deep recursion.',
  8: 'Output limit exceeded (SIGXFSZ): your code printed too much. Remove debug prints inside loops.',
  9: 'Arithmetic error (SIGFPE): usually a division or modulo by zero.',
  10: 'Program aborted (SIGABRT): an uncaught exception, a failed assertion or running out of memory.',
};

function runtimeErrorMessage(result, cleanedStderr) {
  if (result.statusId === STATUS.ACCEPTED) {
    return 'Your code stopped before returning a result (for example by calling exit()). Return the answer instead.';
  }
  const lead = SIGNAL_MESSAGES[result.statusId];
  if (cleanedStderr) return lead ? `${lead}\n\n${cleanedStderr}` : cleanedStderr;
  return lead || result.message || result.statusDescription || 'Runtime error';
}

const tleMessage = (limits) =>
  `Your code took too long${limits?.cpuTimeLimit ? ` (limit ${limits.cpuTimeLimit}s for all tests together)` : ''}. ` +
  'Look for an approach with a better time complexity, or check for an infinite loop.';

const SYNTAX_ERROR = /\b(SyntaxError|IndentationError|TabError)\b/;

/**
 * Turn a raw (normalized) judge result into a verdict with per-test details.
 * `tests` are the test cases that were sent, in order: { input, expected?, isHidden?, label? }.
 * When `expected` is missing (custom input) the test is only reported as "ran".
 */
export function evaluateRun({ language, signature, compareMode = 'exact', tests, meta, nonce, result, limits }) {
  const total = tests.length;
  const base = {
    verdict: 'Accepted',
    passedCount: 0,
    totalCount: total,
    runtime: null,
    memory: Number.isFinite(result.memory) ? result.memory : null,
    processTime: Number.isFinite(result.time) ? Math.round(result.time * 1000) : null,
    errorMessage: '',
    compileOutput: '',
    preamble: '',
    failedIndex: -1,
    tests: [],
  };
  const skippedAll = () =>
    tests.map((t, index) => ({ index, status: 'skipped', isHidden: !!t.isHidden, label: t.label || '', input: t.input, expected: t.expected ?? null }));

  if (result.statusId === STATUS.COMPILATION_ERROR) {
    const text = result.compileOutput || result.stderr || result.message || 'Compilation failed';
    return { ...base, verdict: 'Compilation Error', compileOutput: cleanErrorOutput(language, text, meta, signature), tests: skippedAll() };
  }
  if (result.statusId >= STATUS.INTERNAL_ERROR || result.statusId <= STATUS.PROCESSING || !result.statusId) {
    return {
      ...base,
      verdict: 'Internal Error',
      errorMessage: 'The code runner had a hiccup on its side. This attempt was not counted, please try again.',
      tests: skippedAll(),
    };
  }

  const parsed = parseDriverOutput(result.stdout, nonce, total);
  const anyStarted = parsed.tests.some((t) => t.started);
  const cleanedStderr = cleanErrorOutput(language, result.stderr, meta, signature);

  if (!anyStarted && (language === 'python' || language === 'javascript') && SYNTAX_ERROR.test(result.stderr || '')) {
    return { ...base, verdict: 'Compilation Error', compileOutput: cleanedStderr, tests: skippedAll() };
  }

  let verdict = 'Accepted';
  let failedIndex = -1;
  let errorMessage = '';
  let passedCount = 0;
  let runtime = 0;
  let crashAssigned = false;
  const out = [];

  for (let i = 0; i < total; i += 1) {
    const t = tests[i];
    const pt = parsed.tests[i];
    const entry = {
      index: i,
      status: 'skipped',
      isHidden: !!t.isHidden,
      label: t.label || '',
      input: t.input,
      expected: t.expected ?? null,
      output: null,
      stdout: pt.stdout,
      ms: pt.ms,
    };
    if (pt.finished) {
      runtime += pt.ms;
      entry.output = pt.value;
      if (t.expected == null) entry.status = 'ran';
      else if (outputsMatch(t.expected, pt.value, compareMode)) {
        entry.status = 'passed';
        passedCount += 1;
      } else {
        entry.status = 'failed';
        if (failedIndex < 0) {
          failedIndex = i;
          verdict = 'Wrong Answer';
        }
      }
    } else if (!crashAssigned) {
      // The first test that never printed a result is where the program crashed or ran out of time.
      crashAssigned = true;
      const timedOut = result.statusId === STATUS.TIME_LIMIT;
      entry.status = timedOut ? 'timeout' : 'error';
      if (failedIndex < 0) {
        failedIndex = i;
        verdict = timedOut ? 'Time Limit Exceeded' : 'Runtime Error';
        errorMessage = timedOut ? tleMessage(limits) : runtimeErrorMessage(result, cleanedStderr);
      }
    }
    out.push(entry);
  }

  return {
    ...base,
    verdict,
    passedCount,
    failedIndex,
    errorMessage,
    runtime: Math.round(runtime * 100) / 100,
    preamble: parsed.preamble,
    tests: out,
  };
}

/** Strip everything about hidden tests that the browser must never see. */
export function toClientResult(evaluation) {
  return {
    ...evaluation,
    tests: evaluation.tests.map((t) =>
      t.isHidden
        ? { index: t.index, status: t.status, isHidden: true, label: t.label, ms: t.ms }
        : {
            index: t.index,
            status: t.status,
            isHidden: false,
            label: t.label,
            input: t.input,
            expected: t.expected,
            output: t.output,
            stdout: t.stdout,
            ms: t.ms,
          },
    ),
  };
}
