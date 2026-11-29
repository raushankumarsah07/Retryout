import { usesListNode, usesTreeNode } from '../types.js';

const JSDOC = {
  int: 'number',
  long: 'number',
  bool: 'boolean',
  string: 'string',
  'int[]': 'number[]',
  'string[]': 'string[]',
  'int[][]': 'number[][]',
  ListNode: 'ListNode',
  TreeNode: 'TreeNode',
};

const DEFAULT_RETURN = {
  int: '0',
  long: '0',
  bool: 'false',
  string: "''",
  'int[]': '[]',
  'string[]': '[]',
  'int[][]': '[]',
  ListNode: 'null',
  TreeNode: 'null',
};

const READ = {
  int: 'rd()',
  long: 'rd()',
  bool: '(rd() !== 0)',
  string: 'rdStr()',
  'int[]': 'rdArr()',
  'string[]': 'rdStrArr()',
  'int[][]': 'rdMat()',
  ListNode: 'rdList()',
  TreeNode: 'rdTree()',
};

const LIST_DOC = [
  '/**',
  ' * Definition for singly-linked list.',
  ' * function ListNode(val, next) {',
  ' *     this.val = (val === undefined ? 0 : val);',
  ' *     this.next = (next === undefined ? null : next);',
  ' * }',
  ' */',
].join('\n');

const TREE_DOC = [
  '/**',
  ' * Definition for a binary tree node.',
  ' * function TreeNode(val, left, right) {',
  ' *     this.val = (val === undefined ? 0 : val);',
  ' *     this.left = (left === undefined ? null : left);',
  ' *     this.right = (right === undefined ? null : right);',
  ' * }',
  ' */',
].join('\n');

export function starter(sig) {
  const parts = [];
  if (usesListNode(sig)) parts.push(LIST_DOC);
  if (usesTreeNode(sig)) parts.push(TREE_DOC);
  const docType = (t) => (t === 'ListNode' || t === 'TreeNode' ? `${t} | null` : JSDOC[t]);
  parts.push(
    [
      '/**',
      ...sig.params.map((p) => ` * @param {${docType(p.type)}} ${p.name}`),
      ` * @return {${docType(sig.returnType)}}`,
      ' */',
      `var ${sig.functionName} = function (${sig.params.map((p) => p.name).join(', ')}) {`,
      '  // Write your solution here',
      `  return ${DEFAULT_RETURN[sig.returnType]};`,
      '};',
    ].join('\n'),
  );
  return `${parts.join('\n')}\n`;
}

function driver(sig) {
  const fn = sig.functionName;
  const reads = sig.params.map((p, i) => `    const a${i} = ${READ[p.type]};`).join('\n');
  const args = sig.params.map((_, i) => `a${i}`).join(', ');
  return `;(function RO_driver() {
  'use strict';
  function RO_ListNode(val, next) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
  }
  function RO_TreeNode(val, left, right) {
    this.val = val === undefined ? 0 : val;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
  }
  if (typeof globalThis.ListNode === 'undefined') globalThis.ListNode = RO_ListNode;
  if (typeof globalThis.TreeNode === 'undefined') globalThis.TreeNode = RO_TreeNode;

  const RO_target =
    typeof ${fn} === 'function'
      ? ${fn}
      : typeof Solution === 'function' && Solution.prototype && typeof Solution.prototype.${fn} === 'function'
        ? (...xs) => new Solution().${fn}(...xs)
        : null;
  if (!RO_target) throw new Error('Could not find the function "${fn}". Keep the function name from the starter code.');

  const data = require('fs').readFileSync(0, 'utf8');
  let p = 0;
  function rd() {
    let c = data.charCodeAt(p);
    while (p < data.length && c !== 45 && (c < 48 || c > 57)) c = data.charCodeAt(++p);
    if (p >= data.length) throw new Error('driver: unexpected end of input');
    let neg = false;
    if (c === 45) { neg = true; c = data.charCodeAt(++p); }
    let r = 0;
    while (c >= 48 && c <= 57) { r = r * 10 + (c - 48); c = data.charCodeAt(++p); }
    return neg ? -r : r;
  }
  function rdArr() { const n = rd(); const v = new Array(n); for (let i = 0; i < n; i++) v[i] = rd(); return v; }
  function rdStr() { return Buffer.from(rdArr()).toString('utf8'); }
  function rdStrArr() { const n = rd(); const v = new Array(n); for (let i = 0; i < n; i++) v[i] = rdStr(); return v; }
  function rdMat() { const n = rd(); const v = new Array(n); for (let i = 0; i < n; i++) v[i] = rdArr(); return v; }
  function rdList() {
    const v = rdArr();
    let head = null;
    for (let i = v.length - 1; i >= 0; i--) head = new RO_ListNode(v[i], head);
    return head;
  }
  function rdTree() {
    const n = rd();
    const nodes = new Array(n);
    for (let i = 0; i < n; i++) nodes[i] = rd() !== 0 ? new RO_TreeNode(rd()) : null;
    if (n === 0 || !nodes[0]) return null;
    const q = [nodes[0]];
    let head = 0;
    let i = 1;
    while (head < q.length && i < n) {
      const cur = q[head++];
      cur.left = nodes[i++];
      if (cur.left) q.push(cur.left);
      if (i < n) { cur.right = nodes[i++]; if (cur.right) q.push(cur.right); }
    }
    return nodes[0];
  }

  function str(s) {
    return JSON.stringify(s).replace(/[\\u007f-\\uffff]/g, (ch) => '\\\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
  }
  function w(x) {
    if (x === null || x === undefined) return 'null';
    if (typeof x === 'boolean') return x ? 'true' : 'false';
    if (typeof x === 'bigint') return x.toString();
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) return 'null';
      if (Number.isInteger(x)) return Object.is(x, -0) ? '0' : String(x);
      return String(x);
    }
    if (typeof x === 'string') return str(x);
    if (Array.isArray(x) || ArrayBuffer.isView(x) || x instanceof Set) return '[' + Array.from(x, w).join(',') + ']';
    return str(String(x));
  }
  function ser(x, kind) {
    if (x === null || x === undefined) return kind === 'ListNode' || kind === 'TreeNode' ? '[]' : 'null';
    if (kind === 'bool' && typeof x === 'number') return x !== 0 ? 'true' : 'false';
    if (kind === 'ListNode' && typeof x === 'object' && 'val' in x) {
      const out = [];
      for (let n = x; n && out.length < 200000; n = n.next) out.push(w(n.val));
      return '[' + out.join(',') + ']';
    }
    if (kind === 'TreeNode' && typeof x === 'object' && 'val' in x) {
      const out = [];
      const q = [x];
      let head = 0;
      while (head < q.length && out.length < 400000) {
        const n = q[head++];
        if (n) { out.push(w(n.val)); q.push(n.left || null, n.right || null); } else out.push('null');
      }
      while (out.length && out[out.length - 1] === 'null') out.pop();
      return '[' + out.join(',') + ']';
    }
    return w(x);
  }

  const nonce = rd();
  const total = rd();
  for (let t = 0; t < total; t++) {
${reads}
    process.stdout.write('\\n__RO' + nonce + '_S_' + t + '\\n');
    const start = process.hrtime.bigint();
    const res = RO_target(${args});
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    process.stdout.write('\\n__RO' + nonce + '_R_' + t + '_' + ms.toFixed(3) + '_' + ser(res, ${JSON.stringify(sig.returnType)}) + '\\n');
  }
})();
`;
}

export function build(sig, code) {
  const source = `${code}\n${driver(sig)}`;
  return { source, meta: { userLines: code.split('\n').length } };
}

export function cleanError(text, meta) {
  if (!text) return { text: '', driverFault: false };
  const { userLines } = meta;
  const out = [];
  let driverFault = false;
  let skipBlock = false;
  let firstFrame = true;
  const inUser = (n) => n >= 1 && n <= userLines;
  for (const line of text.split('\n')) {
    if (/^Node\.js v\d/.test(line)) continue;
    const header = line.match(/^(?:.*\/)?script\.js:(\d+)$/);
    if (header) {
      const n = Number(header[1]);
      if (inUser(n)) out.push(`solution.js:${n}`);
      else {
        driverFault = true;
        skipBlock = true;
      }
      continue;
    }
    if (skipBlock) {
      if (line.trim() === '') skipBlock = false;
      continue;
    }
    if (/^\s+at\s/.test(line)) {
      if (/\(?node:/.test(line)) continue;
      const loc = line.match(/script\.js:(\d+)(?::\d+)?/);
      if (loc) {
        const n = Number(loc[1]);
        if (!inUser(n)) {
          if (firstFrame) driverFault = true;
          firstFrame = false;
          continue;
        }
        firstFrame = false;
        out.push(line.replace(/(?:\/[\w.-]+)*\/script\.js/, 'solution.js'));
        continue;
      }
      firstFrame = false;
      out.push(line);
      continue;
    }
    out.push(line.replace(/(?:\/[\w.-]+)*\/script\.js/g, 'solution.js'));
  }
  return { text: out.join('\n').trim(), driverFault };
}
