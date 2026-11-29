export default {
  title: 'Compress the Retry Log',
  slug: 'compress-the-retry-log',
  difficulty: 'Easy',
  topics: ['Strings'],
  companyTags: ['Zoho', 'Cognizant', 'Capgemini'],
  order: 3,
  description: `
Every submission you make on Retryout adds a one-letter verdict to your attempt log, such as \`w\` for Wrong Answer, \`t\` for Time Limit Exceeded or \`a\` for Accepted. After a rough week, Neha's log is a long string of lowercase letters, and she wants a shorter version to paste into her study journal.

To compress the log, replace every **maximal run** of the same letter (a block of equal neighbouring letters that cannot be extended) by that letter followed by the length of the run, written in decimal. The length is written **only if it is greater than \`1\`**: a run \`ccc\` becomes \`c3\`, while a lone \`c\` stays \`c\`.

If the compressed string is **not strictly shorter** than the original log, compression is not worth it: return the log unchanged. Otherwise return the compressed string.
`,
  constraints: `
- \`1 <= log.length <= 10^5\`
- \`log\` consists of lowercase English letters only.
`,
  signature: { functionName: 'compressLog', params: [{ name: 'log', type: 'string' }], returnType: 'string' },
  examples: [
    {
      args: ['tttwwwwwa'],
      output: 't3w5a',
      explanation: 'The runs are ttt, wwwww and a, which become t3, w5 and a. The result has 5 characters instead of 9.',
    },
    {
      args: ['aabcc'],
      output: 'aabcc',
      explanation: 'The compressed form a2bc2 also has 5 characters. It is not strictly shorter, so the original log is returned.',
    },
    {
      args: ['rwwwwwwwwwwwwa'],
      output: 'rw12a',
      explanation: 'The run of twelve w letters is written as w12: a run length can have more than one digit.',
    },
  ],
  hints: [
    'Process the log run by run: starting from a position, find where the block of equal letters ends.',
    'For each run, append the letter, then append its length as a decimal number (it may have several digits) only if the length is at least 2.',
    'Build the answer with a string builder or a list of pieces, make sure the final run is written too, and compare lengths before returning.',
  ],
  solution: `
### Approach: scan the runs and build the result once

1. Walk through \`log\` with an index \`i\`. From \`i\`, advance \`j\` while \`log[j] == log[i]\`; the run length is \`j - i\`.
2. Append \`log[i]\` to a builder, and append the decimal digits of \`j - i\` only if it is greater than 1. A run of 12 adds the two characters \`12\`.
3. Continue from \`i = j\` until the end, so the final run is written as well.
4. Return the compressed string if it is strictly shorter than \`log\`, otherwise return \`log\`.

Use a string builder (\`StringBuilder\`, a list joined at the end, or appending to a C++ \`string\`) so the total work stays linear.

**Complexity:** \`O(n)\` time and \`O(n)\` extra space for the result.

**Retry tip:** the common mistake is turning the count into a single character (like \`'0' + count\`), which breaks as soon as a run reaches 10. Test \`"ttttttttttw"\` (ten \`t\` letters, then \`w\`): the answer is \`"t10w"\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    string compressLog(string log) {
        string out;
        int n = log.size();
        for (int i = 0; i < n;) {
            int j = i;
            while (j < n && log[j] == log[i]) j++;
            out += log[i];
            if (j - i > 1) out += to_string(j - i);  // the count may have several digits
            i = j;
        }
        return out.size() < log.size() ? out : log;
    }
};
`,
    java: `
class Solution {
    public String compressLog(String log) {
        StringBuilder out = new StringBuilder();
        int n = log.length();
        for (int i = 0; i < n;) {
            int j = i;
            while (j < n && log.charAt(j) == log.charAt(i)) j++;
            out.append(log.charAt(i));
            if (j - i > 1) out.append(j - i);  // the count may have several digits
            i = j;
        }
        return out.length() < n ? out.toString() : log;
    }
}
`,
    python: `
class Solution:
    def compressLog(self, log: str) -> str:
        parts = []
        for letter, run in groupby(log):
            count = sum(1 for _ in run)
            parts.append(letter + str(count) if count > 1 else letter)
        out = "".join(parts)
        return out if len(out) < len(log) else log
`,
    javascript: `
/**
 * @param {string} log
 * @return {string}
 */
var compressLog = function (log) {
  const parts = [];
  for (let i = 0; i < log.length; ) {
    let j = i;
    while (j < log.length && log[j] === log[i]) j++;
    parts.push(j - i > 1 ? log[i] + (j - i) : log[i]); // the count may have several digits
    i = j;
  }
  const out = parts.join('');
  return out.length < log.length ? out : log;
};
`,
  },
  reference(log) {
    const parts = [];
    for (let i = 0; i < log.length; ) {
      let j = i;
      while (j < log.length && log[j] === log[i]) j += 1;
      parts.push(j - i > 1 ? log[i] + String(j - i) : log[i]);
      i = j;
    }
    const out = parts.join('');
    return out.length < log.length ? out : log;
  },
  tests(kit) {
    // Runs with random lengths; neighbouring runs always use different letters.
    const runs = (count, minLen, maxLen, alphabet) => {
      const parts = [];
      let prev = '';
      for (let r = 0; r < count; r += 1) {
        let c = kit.pick(alphabet);
        while (c === prev) c = kit.pick(alphabet);
        parts.push(c.repeat(kit.int(minLen, maxLen)));
        prev = c;
      }
      return parts.join('');
    };
    return [
      { label: 'Single letter', args: ['a'] },
      { label: 'Two equal letters (no gain)', args: ['ww'] },
      { label: 'Three equal letters', args: ['ttt'] },
      { label: 'No two neighbours equal', args: ['retryout'] },
      { label: 'Trap: same length keeps the original', args: ['aabbccdd'] },
      { label: 'Trap: last run must be written', args: ['abccccccc'] },
      { label: 'Trap: run of exactly 10', args: [`a${'t'.repeat(10)}`] },
      { label: 'Many two-digit runs', args: [runs(40, 10, 99, 'atwrc')] },
      { label: 'Large: random runs', args: [runs(1100, 1, 20, 'atwrc')] },
      { label: 'Large: only runs of one or two letters (no gain)', args: [runs(3000, 1, 2, 'atw')] },
      { label: 'Large: one giant run', args: ['w'.repeat(10000)] },
    ];
  },
};
