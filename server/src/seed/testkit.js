// Deterministic random helpers for generating hidden test cases in seed problems.
import { TreeNode, treeToArray } from '../services/codegen/types.js';

export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeKit(rng) {
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /** Level-order array (LeetCode format) of a binary tree with n nodes. */
  function tree(n, lo, hi, shape = 'random') {
    if (n <= 0) return [];
    const vals = Array.from({ length: n }, () => int(lo, hi));
    const nodes = vals.map((v) => new TreeNode(v));
    if (shape === 'complete') {
      for (let i = 0; i < n; i += 1) {
        if (2 * i + 1 < n) nodes[i].left = nodes[2 * i + 1];
        if (2 * i + 2 < n) nodes[i].right = nodes[2 * i + 2];
      }
    } else if (shape === 'left' || shape === 'right' || shape === 'zigzag') {
      for (let i = 1; i < n; i += 1) {
        const goLeft = shape === 'left' || (shape === 'zigzag' && i % 2 === 1);
        if (goLeft) nodes[i - 1].left = nodes[i];
        else nodes[i - 1].right = nodes[i];
      }
    } else {
      const open = [[nodes[0], 'left'], [nodes[0], 'right']];
      for (let i = 1; i < n; i += 1) {
        const k = int(0, open.length - 1);
        const [parent, side] = open[k];
        open[k] = open[open.length - 1];
        open.pop();
        parent[side] = nodes[i];
        open.push([nodes[i], 'left'], [nodes[i], 'right']);
      }
    }
    return treeToArray(nodes[0]);
  }

  return {
    rng,
    int,
    shuffle,
    tree,
    bool: (p = 0.5) => rng() < p,
    pick: (arr) => arr[int(0, arr.length - 1)],
    array: (n, lo, hi) => Array.from({ length: n }, () => int(lo, hi)),
    distinct(n, lo, hi) {
      if (hi - lo + 1 < n) throw new Error('range too small for distinct values');
      const seen = new Set();
      while (seen.size < n) seen.add(int(lo, hi));
      return shuffle([...seen]);
    },
    string: (n, alphabet = 'abcdefghijklmnopqrstuvwxyz') =>
      Array.from({ length: n }, () => alphabet[int(0, alphabet.length - 1)]).join(''),
  };
}
