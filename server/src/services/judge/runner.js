import { buildProgram, encodeStdin, makeNonce, parseInput, timeLimitsFor } from '../codegen/index.js';
import { evaluateRun } from './evaluate.js';

/**
 * Build the program for one language, run every test in a single judge call and grade it.
 * tests: [{ input, expected?, isHidden?, label?, args? }]
 */
export async function runTests({ judge, language, code, signature, compareMode = 'exact', tests, timeLimit = 2 }) {
  const { source, meta } = buildProgram(language, signature, code);
  const nonce = makeNonce();
  const argsList = tests.map((t) => t.args ?? parseInput(signature, t.input));
  const stdin = encodeStdin(signature, argsList, nonce);
  const limits = timeLimitsFor(language, timeLimit);
  const result = await judge.execute({ language, source, stdin, ...limits });
  const evaluation = evaluateRun({ language, signature, compareMode, tests, meta, nonce, result, limits });
  return { ...evaluation, judgeStatus: result.statusDescription, stdinBytes: Buffer.byteLength(stdin) };
}
