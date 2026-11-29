// Dev-only helper used by scripts/verify-problems.js to check OUR reference
// solutions on this machine. The API server never uses it: user code only runs on Judge0.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STD_HEADERS = [
  'algorithm', 'array', 'bitset', 'cassert', 'cctype', 'cfloat', 'chrono', 'climits', 'cmath', 'complex',
  'cstddef', 'cstdint', 'cstdio', 'cstdlib', 'cstring', 'ctime', 'deque', 'fstream', 'functional',
  'initializer_list', 'iomanip', 'iostream', 'istream', 'iterator', 'limits', 'list', 'map', 'memory',
  'numeric', 'optional', 'ostream', 'queue', 'random', 'regex', 'set', 'sstream', 'stack', 'stdexcept',
  'string', 'string_view', 'tuple', 'type_traits', 'unordered_map', 'unordered_set', 'utility', 'valarray',
  'variant', 'vector',
];

function run(cmd, args, { cwd, stdin = '', timeoutMs }) {
  return new Promise((resolve) => {
    const started = process.hrtime.bigint();
    const child = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: -1, signal: null, stdout, stderr: `${stderr}${err.message}`, timedOut: false, ms: 0 });
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, timedOut, ms: Number(process.hrtime.bigint() - started) / 1e6 });
    });
    child.stdin.on('error', () => {});
    child.stdin.end(stdin);
  });
}

const SIGNAL_STATUS = { SIGSEGV: 7, SIGBUS: 7, SIGXFSZ: 8, SIGFPE: 9, SIGABRT: 10 };

function toJudgeResult(r) {
  const base = { stdout: r.stdout, stderr: r.stderr, time: r.ms / 1000, memory: null, compileOutput: '', message: '' };
  if (r.timedOut) return { ...base, statusId: 5, statusDescription: 'Time Limit Exceeded' };
  if (r.signal) return { ...base, statusId: SIGNAL_STATUS[r.signal] ?? 12, statusDescription: `Runtime Error (${r.signal})` };
  if (r.code !== 0) return { ...base, statusId: 11, statusDescription: 'Runtime Error (NZEC)' };
  return { ...base, statusId: 3, statusDescription: 'Accepted' };
}

const compileError = (stderr) => ({
  statusId: 6,
  statusDescription: 'Compilation Error',
  compileOutput: stderr,
  stdout: '',
  stderr: '',
  message: '',
  time: null,
  memory: null,
});

export function createLocalJudge() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'retryout-verify-'));
  const include = path.join(root, 'include');
  fs.mkdirSync(path.join(include, 'bits'), { recursive: true });
  fs.writeFileSync(path.join(include, 'bits', 'stdc++.h'), STD_HEADERS.map((h) => `#include <${h}>`).join('\n'));
  let counter = 0;

  return {
    name: 'local',
    async execute({ language, source, stdin, cpuTimeLimit = 5 }) {
      counter += 1;
      const dir = path.join(root, `run-${counter}`);
      fs.mkdirSync(dir);
      const timeoutMs = Math.max(4000, cpuTimeLimit * 3000);
      if (language === 'cpp') {
        fs.writeFileSync(path.join(dir, 'main.cpp'), source);
        const c = await run('g++', ['-std=gnu++17', '-O2', '-w', '-I', include, 'main.cpp', '-o', 'prog'], { cwd: dir, timeoutMs: 120000 });
        if (c.code !== 0) return compileError(c.stderr);
        return toJudgeResult(await run(path.join(dir, 'prog'), [], { cwd: dir, stdin, timeoutMs }));
      }
      if (language === 'java') {
        fs.writeFileSync(path.join(dir, 'Main.java'), source);
        const c = await run('javac', ['-encoding', 'UTF-8', '-nowarn', 'Main.java'], { cwd: dir, timeoutMs: 120000 });
        if (c.code !== 0) return compileError(c.stderr);
        return toJudgeResult(await run('java', ['-cp', dir, 'Main'], { cwd: dir, stdin, timeoutMs: timeoutMs + 2000 }));
      }
      if (language === 'python') {
        fs.writeFileSync(path.join(dir, 'script.py'), source);
        return toJudgeResult(await run('python3', ['script.py'], { cwd: dir, stdin, timeoutMs }));
      }
      if (language === 'javascript') {
        fs.writeFileSync(path.join(dir, 'script.js'), source);
        return toJudgeResult(await run('node', ['script.js'], { cwd: dir, stdin, timeoutMs }));
      }
      throw new Error(`Unsupported language ${language}`);
    },
    cleanup() {
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}
