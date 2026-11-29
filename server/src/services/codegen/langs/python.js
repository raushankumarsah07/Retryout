import { usesListNode, usesTreeNode } from '../types.js';

const HINT_TYPE = {
  int: 'int',
  long: 'int',
  bool: 'bool',
  string: 'str',
  'int[]': 'List[int]',
  'string[]': 'List[str]',
  'int[][]': 'List[List[int]]',
  ListNode: 'Optional[ListNode]',
  TreeNode: 'Optional[TreeNode]',
};

const DEFAULT_RETURN = {
  int: '0',
  long: '0',
  bool: 'False',
  string: '""',
  'int[]': '[]',
  'string[]': '[]',
  'int[][]': '[]',
  ListNode: 'None',
  TreeNode: 'None',
};

const READ = {
  int: '_rd()',
  long: '_rd()',
  bool: '(_rd() != 0)',
  string: '_rd_str()',
  'int[]': '_rd_arr()',
  'string[]': '_rd_str_arr()',
  'int[][]': '_rd_mat()',
  ListNode: '_rd_list()',
  TreeNode: '_rd_tree()',
};

const LIST_DEF = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next`;

const TREE_DEF = `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right`;

const asComment = (title, def) => [`# ${title}`, ...def.split('\n').map((l) => `# ${l}`)].join('\n');

export function starter(sig) {
  const parts = [];
  if (usesListNode(sig)) parts.push(asComment('Definition for singly-linked list.', LIST_DEF));
  if (usesTreeNode(sig)) parts.push(asComment('Definition for a binary tree node.', TREE_DEF));
  const params = ['self', ...sig.params.map((p) => `${p.name}: ${HINT_TYPE[p.type]}`)].join(', ');
  parts.push(
    [
      'class Solution:',
      `    def ${sig.functionName}(${params}) -> ${HINT_TYPE[sig.returnType]}:`,
      '        # Write your solution here',
      `        return ${DEFAULT_RETURN[sig.returnType]}`,
    ].join('\n'),
  );
  return `${parts.join('\n')}\n`;
}

function prelude(sig) {
  const lines = [
    'import sys, math, heapq, bisect, itertools, functools, collections, string, re, random, operator',
    'from typing import *',
    'from collections import deque, defaultdict, Counter, OrderedDict',
    'from functools import lru_cache, cache, reduce, cmp_to_key',
    'from heapq import heappush, heappop, heapify, heappushpop, heapreplace, nlargest, nsmallest',
    'from bisect import bisect, bisect_left, bisect_right, insort',
    'from itertools import accumulate, permutations, combinations, product, groupby, chain, zip_longest',
    'from math import gcd, inf, sqrt, ceil, floor, comb, perm, factorial, isqrt, log2',
    'sys.setrecursionlimit(1 << 20)',
  ];
  if (usesListNode(sig)) lines.push(LIST_DEF);
  if (usesTreeNode(sig)) lines.push(TREE_DEF);
  return lines.join('\n');
}

function driver(sig) {
  const reads = sig.params.map((p, i) => `        _a${i} = ${READ[p.type]}`).join('\n');
  const args = sig.params.map((_, i) => `_a${i}`).join(', ');
  const ret = JSON.stringify(sig.returnType);
  return `
def _ro_main():
    import sys as _sys, time as _time, json as _json
    from collections import deque as _deque
    _data = _sys.stdin.buffer.read().split()
    _pos = 0

    def _rd():
        nonlocal _pos
        if _pos >= len(_data):
            raise EOFError("driver: unexpected end of input")
        _pos += 1
        return int(_data[_pos - 1])

    def _rd_arr():
        nonlocal _pos
        n = _rd()
        v = [int(x) for x in _data[_pos:_pos + n]]
        _pos += n
        return v

    def _rd_str():
        return bytes(_rd_arr()).decode("utf-8")

    def _rd_str_arr():
        return [_rd_str() for _ in range(_rd())]

    def _rd_mat():
        return [_rd_arr() for _ in range(_rd())]

    def _rd_list():
        head = None
        for x in reversed(_rd_arr()):
            head = ListNode(x, head)
        return head

    def _rd_tree():
        n = _rd()
        nodes = []
        for _ in range(n):
            present = _rd() != 0
            nodes.append(TreeNode(_rd()) if present else None)
        if n == 0 or nodes[0] is None:
            return None
        q = _deque([nodes[0]])
        i = 1
        while q and i < n:
            cur = q.popleft()
            cur.left = nodes[i]
            i += 1
            if cur.left is not None:
                q.append(cur.left)
            if i < n:
                cur.right = nodes[i]
                i += 1
                if cur.right is not None:
                    q.append(cur.right)
        return nodes[0]

    def _w(x):
        if x is None:
            return "null"
        if isinstance(x, bool):
            return "true" if x else "false"
        if isinstance(x, int):
            return str(x)
        if isinstance(x, float):
            if x != x or x in (float("inf"), float("-inf")):
                return "null"
            if abs(x) < 9e15 and x == int(x):
                return str(int(x))
            return repr(x)
        if isinstance(x, str):
            return _json.dumps(x)
        if isinstance(x, (bytes, bytearray)):
            return _json.dumps(bytes(x).decode("utf-8", "replace"))
        if isinstance(x, dict):
            x = list(x)
        try:
            return "[" + ",".join(_w(e) for e in x) + "]"
        except TypeError:
            return _json.dumps(str(x))

    def _ser(x, kind):
        if x is None:
            return "[]" if kind in ("ListNode", "TreeNode") else "null"
        if kind == "bool" and isinstance(x, int):
            return "true" if x else "false"
        if kind == "ListNode" and hasattr(x, "next"):
            out = []
            while x is not None and len(out) < 200000:
                out.append(_w(x.val))
                x = x.next
            return "[" + ",".join(out) + "]"
        if kind == "TreeNode" and hasattr(x, "left"):
            out = []
            q = _deque([x])
            while q and len(out) < 400000:
                node = q.popleft()
                if node is None:
                    out.append("null")
                else:
                    out.append(_w(node.val))
                    q.append(node.left)
                    q.append(node.right)
            while out and out[-1] == "null":
                out.pop()
            return "[" + ",".join(out) + "]"
        return _w(x)

    _nonce = _rd()
    _total = _rd()
    for _t in range(_total):
${reads}
        print(f"\\n__RO{_nonce}_S_{_t}", flush=True)
        _start = _time.perf_counter()
        _res = Solution().${sig.functionName}(${args})
        _ms = (_time.perf_counter() - _start) * 1000
        print(f"\\n__RO{_nonce}_R_{_t}_{_ms:.3f}_{_ser(_res, ${ret})}", flush=True)


_ro_main()
`;
}

export function build(sig, code) {
  const pre = prelude(sig);
  const source = `${pre}\n${code}\n${driver(sig)}`;
  return { source, meta: { preludeLines: pre.split('\n').length, userLines: code.split('\n').length } };
}

export function cleanError(text, meta) {
  if (!text) return { text: '', driverFault: false };
  const { preludeLines, userLines } = meta;
  const out = [];
  let skipping = false;
  let lastFrameInDriver = false;
  for (const line of text.split('\n')) {
    const frame = line.match(/^(\s*)File "([^"]*)", line (\d+)(.*)$/);
    if (frame) {
      const n = Number(frame[3]);
      const isScript = /(^|\/)script\.py$/.test(frame[2]);
      if (!isScript) {
        skipping = false;
        lastFrameInDriver = false;
        out.push(line);
      } else if (n > preludeLines && n <= preludeLines + userLines) {
        skipping = false;
        lastFrameInDriver = false;
        out.push(`${frame[1]}File "solution.py", line ${n - preludeLines}${frame[4]}`);
      } else {
        skipping = true;
        lastFrameInDriver = true;
      }
      continue;
    }
    if (skipping && /^\s{4,}\S/.test(line)) continue;
    skipping = false;
    out.push(line);
  }
  return { text: out.join('\n').trim(), driverFault: lastFrameInDriver };
}
