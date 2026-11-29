// Encodes test inputs into a whitespace separated stream of integers.
// Every driver only needs "read next integer", which keeps the generated
// readers tiny and makes strings with spaces/unicode safe (sent as UTF-8 bytes).

function pushString(out, s) {
  const bytes = Buffer.from(s, 'utf8');
  out.push(bytes.length);
  for (const b of bytes) out.push(b);
}

function pushIntArray(out, arr) {
  out.push(arr.length);
  for (const v of arr) out.push(v);
}

export function encodeValue(type, value, out) {
  switch (type) {
    case 'int':
    case 'long':
      out.push(value);
      break;
    case 'bool':
      out.push(value ? 1 : 0);
      break;
    case 'string':
      pushString(out, value);
      break;
    case 'int[]':
    case 'ListNode':
      pushIntArray(out, value);
      break;
    case 'string[]':
      out.push(value.length);
      for (const s of value) pushString(out, s);
      break;
    case 'int[][]':
      out.push(value.length);
      for (const row of value) pushIntArray(out, row);
      break;
    case 'TreeNode':
      out.push(value.length);
      for (const v of value) {
        if (v === null) out.push(0);
        else out.push(1, v);
      }
      break;
    default:
      throw new Error(`Cannot encode type ${type}`);
  }
}

/**
 * @param signature problem signature
 * @param argsList array of argument arrays (one per test case)
 * @param nonce random integer echoed back in the driver's output markers
 */
export function encodeStdin(signature, argsList, nonce) {
  const lines = [String(nonce), String(argsList.length)];
  for (const args of argsList) {
    const out = [];
    signature.params.forEach((p, i) => encodeValue(p.type, args[i], out));
    lines.push(out.join(' '));
  }
  return `${lines.join('\n')}\n`;
}
