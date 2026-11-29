// Parameter/return types supported by the problem drivers.
// Test inputs are stored as one JSON value per line (in parameter order).

export const TYPES = ['int', 'long', 'bool', 'string', 'int[]', 'string[]', 'int[][]', 'ListNode', 'TreeNode'];

const INT_MIN = -(2 ** 31);
const INT_MAX = 2 ** 31 - 1;

export const usesListNode = (sig) => [sig.returnType, ...sig.params.map((p) => p.type)].includes('ListNode');
export const usesTreeNode = (sig) => [sig.returnType, ...sig.params.map((p) => p.type)].includes('TreeNode');

const isInt = (v) => Number.isInteger(v) && v >= INT_MIN && v <= INT_MAX;
const isLong = (v) => Number.isSafeInteger(v);

/**
 * Validate a JS value against a driver type.
 * Returns an error message or null. `limits` keeps custom inputs small.
 */
export function validateValue(type, value, limits = {}) {
  const maxLen = limits.maxLength ?? Infinity;
  const maxStr = limits.maxString ?? Infinity;
  switch (type) {
    case 'int':
      return isInt(value) ? null : 'must be a 32-bit integer';
    case 'long':
      return isLong(value) ? null : 'must be an integer';
    case 'bool':
      return typeof value === 'boolean' ? null : 'must be true or false';
    case 'string':
      if (typeof value !== 'string') return 'must be a string in double quotes';
      return value.length <= maxStr ? null : `is longer than ${maxStr} characters`;
    case 'int[]':
    case 'ListNode':
      if (!Array.isArray(value)) return 'must be an array like [1,2,3]';
      if (value.length > maxLen) return `has more than ${maxLen} elements`;
      return value.every(isInt) ? null : 'must only contain 32-bit integers';
    case 'string[]':
      if (!Array.isArray(value)) return 'must be an array of strings';
      if (value.length > maxLen) return `has more than ${maxLen} elements`;
      return value.every((s) => typeof s === 'string' && s.length <= maxStr) ? null : 'must only contain strings';
    case 'int[][]': {
      if (!Array.isArray(value)) return 'must be a 2D array like [[1,2],[3]]';
      if (value.length > maxLen) return `has more than ${maxLen} rows`;
      let cells = 0;
      for (const row of value) {
        if (!Array.isArray(row) || !row.every(isInt)) return 'must be an array of integer arrays';
        cells += row.length;
      }
      return cells <= (limits.maxCells ?? Infinity) ? null : 'is too large';
    }
    case 'TreeNode':
      if (!Array.isArray(value)) return 'must be a level-order array like [1,2,null,3]';
      if (value.length > maxLen) return `has more than ${maxLen} entries`;
      if (value.length && value[0] === null) return 'root cannot be null (use [] for an empty tree)';
      return value.every((v) => v === null || isInt(v)) ? null : 'must contain integers or null';
    default:
      return `unknown type ${type}`;
  }
}

/** Parse the stored multi-line input into an array of JS values (one per parameter). */
export function parseInput(signature, input) {
  const lines = String(input ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length !== signature.params.length) {
    throw new Error(`Expected ${signature.params.length} line(s) of input (one per parameter), got ${lines.length}`);
  }
  return lines.map((line, i) => {
    const p = signature.params[i];
    try {
      return JSON.parse(line);
    } catch {
      throw new Error(`"${p.name}" is not valid JSON (strings need double quotes)`);
    }
  });
}

export function validateArgs(signature, args, limits) {
  for (let i = 0; i < signature.params.length; i += 1) {
    const p = signature.params[i];
    const err = validateValue(p.type, args[i], limits);
    if (err) return `"${p.name}" ${err}`;
  }
  return null;
}

/** Serialize argument values back into the stored multi-line format. */
export const formatInput = (args) => args.map((a) => JSON.stringify(a)).join('\n');

/** Human readable "name = value" text used for examples. */
export const describeArgs = (signature, args) =>
  signature.params.map((p, i) => `${p.name} = ${JSON.stringify(args[i])}`).join(', ');

/** Canonical JSON used for expected outputs and comparisons. */
export const canonical = (value) => JSON.stringify(normalizeNumbers(value));

function normalizeNumbers(v) {
  if (typeof v === 'number') return Object.is(v, -0) ? 0 : v;
  if (Array.isArray(v)) return v.map(normalizeNumbers);
  return v;
}

const byCanonical = (a, b) => {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * Normalize a value for comparison.
 * - exact: as is
 * - unordered: top-level array order does not matter
 * - unordered-deep: order inside nested arrays and of the outer array do not matter
 */
export function normalizeForCompare(value, mode = 'exact') {
  const v = normalizeNumbers(value);
  if (!Array.isArray(v) || mode === 'exact') return v;
  if (mode === 'unordered') return [...v].sort(byCanonical);
  if (mode === 'unordered-deep') {
    return v.map((e) => (Array.isArray(e) ? [...e].sort(byCanonical) : e)).sort(byCanonical);
  }
  return v;
}

/** Compare the program's JSON output with the stored expected JSON. */
export function outputsMatch(expectedJson, actualJson, mode = 'exact') {
  let actual;
  try {
    actual = JSON.parse(actualJson);
  } catch {
    return false;
  }
  const expected = JSON.parse(expectedJson);
  return JSON.stringify(normalizeForCompare(expected, mode)) === JSON.stringify(normalizeForCompare(actual, mode));
}

// ---- Helpers for reference solutions and test generators (seed + verification) ----

export class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

export function arrayToList(arr) {
  const dummy = new ListNode();
  let cur = dummy;
  for (const v of arr) {
    cur.next = new ListNode(v);
    cur = cur.next;
  }
  return dummy.next;
}

export function listToArray(head) {
  const out = [];
  for (let n = head; n; n = n.next) out.push(n.val);
  return out;
}

export function arrayToTree(arr) {
  if (!arr.length || arr[0] === null) return null;
  const nodes = arr.map((v) => (v === null ? null : new TreeNode(v)));
  const root = nodes[0];
  const queue = [root];
  let i = 1;
  for (let q = 0; q < queue.length && i < nodes.length; q += 1) {
    const node = queue[q];
    node.left = nodes[i++] ?? null;
    if (node.left) queue.push(node.left);
    if (i < nodes.length) {
      node.right = nodes[i++] ?? null;
      if (node.right) queue.push(node.right);
    }
  }
  return root;
}

export function treeToArray(root) {
  if (!root) return [];
  const out = [];
  const queue = [root];
  for (let q = 0; q < queue.length; q += 1) {
    const node = queue[q];
    if (node) {
      out.push(node.val);
      queue.push(node.left, node.right);
    } else out.push(null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
