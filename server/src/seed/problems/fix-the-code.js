export default {
  title: 'Fix the Code',
  slug: 'fix-the-code',
  difficulty: 'Hard',
  topics: ['DP', 'Strings'],
  companyTags: ['Google', 'Microsoft', 'Amazon'],
  order: 18,
  description: `
Ishaan's submission failed the hidden tests because of a single mangled line. He has the buggy line \`a\` and the correct line \`b\`, and his custom editor charges effort for every edit:

- **insert** one character anywhere in the line: costs \`insertCost\`
- **delete** one character from the line: costs \`deleteCost\`
- **replace** one character with a different character: costs \`replaceCost\`

He may apply any number of edits, in any order, until the line is exactly \`b\`. Characters are case-sensitive, and spaces and symbols are characters like any other.

Return the **minimum total cost** to turn \`a\` into \`b\`. If the lines are already equal, the answer is \`0\`.
`,
  constraints: `
- \`0 <= a.length, b.length <= 1000\`
- \`a\` and \`b\` consist of printable ASCII characters (codes \`32\` to \`126\`)
- \`1 <= insertCost, deleteCost, replaceCost <= 1000\`
`,
  signature: {
    functionName: 'fixCost',
    params: [
      { name: 'a', type: 'string' },
      { name: 'b', type: 'string' },
      { name: 'insertCost', type: 'int' },
      { name: 'deleteCost', type: 'int' },
      { name: 'replaceCost', type: 'int' },
    ],
    returnType: 'int',
  },
  examples: [
    {
      args: ['pritn(x)', 'print(x)', 1, 1, 1],
      output: 2,
      explanation:
        'Replace the `t` with `n` and the `n` with `t` (or delete the `t` and insert it again after the `n`). Either way it takes 2 edits of cost 1.',
    },
    {
      args: ['for(i=0;i<n;i++)', 'for(int i=0;i<n;i++)', 2, 3, 4],
      output: 8,
      explanation: 'Insert the 4 characters `int ` right after `for(`, at a cost of 2 each.',
    },
    {
      args: ['cout<<x', 'cin>>x', 1, 1, 3],
      output: 9,
      explanation:
        'A replace (3) costs more than a delete plus an insert (1 + 1). The cheapest fix keeps `c` and `x`, deletes the other 5 characters of `a` and inserts the 4 missing characters of `b`.',
    },
  ],
  hints: [
    'Focus on the last characters `a[i - 1]` and `b[j - 1]` of two prefixes. In an optimal fix, either they end up matched (free if equal, one replace otherwise), or `a[i - 1]` gets deleted, or `b[j - 1]` gets inserted.',
    'Let `cost[i][j]` be the cheapest way to turn the first `i` characters of `a` into the first `j` characters of `b`. Careful with the first row and column: with these prices they are not `0, 1, 2, ...` any more.',
    '`cost[i][0] = i * deleteCost`, `cost[0][j] = j * insertCost`, and otherwise take the minimum of the diagonal (plus `replaceCost` if the characters differ), `cost[i - 1][j] + deleteCost` and `cost[i][j - 1] + insertCost`. Each row only needs the previous one.',
  ],
  solution: `
### Approach: weighted edit-distance DP

Picture the finished fix as an alignment of the two lines: every character of \`a\` is either kept (matched with an equal character of \`b\`), replaced by a character of \`b\`, or deleted, and every character of \`b\` that is not matched is inserted. Doing edits in a different order, or editing the same spot twice, never helps, so we only need the cheapest alignment. Looking at the last characters of two prefixes gives the recurrence.

1. Let \`cost[i][j]\` be the minimum cost to turn \`a[0..i)\` into \`b[0..j)\`.
2. Base cases: \`cost[0][0] = 0\`, \`cost[i][0] = i * deleteCost\` (delete everything) and \`cost[0][j] = j * insertCost\` (type everything).
3. For \`i, j >= 1\`, take the minimum of:
   - \`cost[i-1][j-1]\` if \`a[i-1] == b[j-1]\`, otherwise \`cost[i-1][j-1] + replaceCost\`;
   - \`cost[i-1][j] + deleteCost\` (delete \`a[i-1]\`);
   - \`cost[i][j-1] + insertCost\` (insert \`b[j-1]\`).
4. The answer is \`cost[a.length][b.length]\`. Row \`i\` only reads row \`i - 1\`, so two rows of length \`b.length + 1\` are enough.

Because the minimum always compares a replace with the "delete, then insert" path, a \`replaceCost\` larger than \`deleteCost + insertCost\` needs no special case. Plain recursion without memoization explores exponentially many alignments; the table fills each of the \`(|a| + 1) * (|b| + 1)\` cells once.

**Complexity:** \`O(|a| * |b|)\` time and \`O(|b|)\` extra space.

**Retry tip:** a delete removes a character of \`a\` and an insert adds a character of \`b\`. Swapping the two prices, or keeping the unit-cost base cases \`0, 1, 2, ...\`, only shows up when the prices differ: for \`a = "abc"\`, \`b = ""\`, \`insertCost = 1\`, \`deleteCost = 4\`, \`replaceCost = 1\` the answer is \`12\`, not \`3\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int fixCost(string a, string b, int insertCost, int deleteCost, int replaceCost) {
        int n = a.size(), m = b.size();
        // prev[j] = cost to turn a[0..i-1) into b[0..j); cur is the row for a[0..i)
        vector<int> prev(m + 1), cur(m + 1);
        for (int j = 0; j <= m; j++) prev[j] = j * insertCost;
        for (int i = 1; i <= n; i++) {
            cur[0] = i * deleteCost;
            for (int j = 1; j <= m; j++) {
                int keep = prev[j - 1] + (a[i - 1] == b[j - 1] ? 0 : replaceCost);
                cur[j] = min({keep, prev[j] + deleteCost, cur[j - 1] + insertCost});
            }
            swap(prev, cur);
        }
        return prev[m];
    }
};
`,
    java: `
class Solution {
    public int fixCost(String a, String b, int insertCost, int deleteCost, int replaceCost) {
        int n = a.length(), m = b.length();
        // prev[j] = cost to turn the first i-1 chars of a into the first j chars of b
        int[] prev = new int[m + 1], cur = new int[m + 1];
        for (int j = 0; j <= m; j++) prev[j] = j * insertCost;
        for (int i = 1; i <= n; i++) {
            cur[0] = i * deleteCost;
            char ca = a.charAt(i - 1);
            for (int j = 1; j <= m; j++) {
                int keep = prev[j - 1] + (ca == b.charAt(j - 1) ? 0 : replaceCost);
                cur[j] = Math.min(keep, Math.min(prev[j] + deleteCost, cur[j - 1] + insertCost));
            }
            int[] tmp = prev;
            prev = cur;
            cur = tmp;
        }
        return prev[m];
    }
}
`,
    python: `
class Solution:
    def fixCost(self, a: str, b: str, insertCost: int, deleteCost: int, replaceCost: int) -> int:
        # prev[j] = cost to turn the part of a processed so far into b[:j]
        prev = [j * insertCost for j in range(len(b) + 1)]
        for i, ca in enumerate(a, 1):
            left = i * deleteCost  # the cell to the left, cur[j - 1]
            cur = [left]
            for cb, diag, up in zip(b, prev, prev[1:]):
                best = diag if ca == cb else diag + replaceCost
                if up + deleteCost < best:
                    best = up + deleteCost
                if left + insertCost < best:
                    best = left + insertCost
                cur.append(best)
                left = best
            prev = cur
        return prev[-1]
`,
    javascript: `
/**
 * @param {string} a
 * @param {string} b
 * @param {number} insertCost
 * @param {number} deleteCost
 * @param {number} replaceCost
 * @return {number}
 */
var fixCost = function (a, b, insertCost, deleteCost, replaceCost) {
  const n = a.length;
  const m = b.length;
  // prev[j] = cost to turn the first i-1 characters of a into the first j characters of b
  let prev = new Array(m + 1);
  let cur = new Array(m + 1);
  for (let j = 0; j <= m; j += 1) prev[j] = j * insertCost;
  for (let i = 1; i <= n; i += 1) {
    cur[0] = i * deleteCost;
    for (let j = 1; j <= m; j += 1) {
      const keep = prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : replaceCost);
      cur[j] = Math.min(keep, prev[j] + deleteCost, cur[j - 1] + insertCost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[m];
};
`,
  },
  reference(a, b, insertCost, deleteCost, replaceCost) {
    const n = a.length;
    const m = b.length;
    let prev = Array.from({ length: m + 1 }, (_, j) => j * insertCost);
    for (let i = 1; i <= n; i += 1) {
      const cur = [i * deleteCost];
      for (let j = 1; j <= m; j += 1) {
        const keep = prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : replaceCost);
        cur.push(Math.min(keep, prev[j] + deleteCost, cur[j - 1] + insertCost));
      }
      prev = cur;
    }
    return prev[m];
  },
  tests(kit) {
    const CODE = 'abcdefghijklmnopqrstuvwxyz0123456789 ();=+<>{}[],.';
    // Apply random single-character edits to a line.
    const mutate = (line, edits) => {
      const chars = line.split('');
      for (let e = 0; e < edits; e += 1) {
        const kind = kit.int(0, 2);
        const pos = kit.int(0, chars.length - 1);
        if (kind === 0) chars.splice(pos, 0, kit.pick(CODE));
        else if (kind === 1) chars.splice(pos, 1);
        else chars[pos] = kit.pick(CODE);
      }
      return chars.join('');
    };
    const longLine = kit.string(960, CODE);
    const trapLine = kit.string(300, 'abcxyz =;');
    return [
      { label: 'Both lines empty', args: ['', '', 5, 5, 5] },
      { label: 'Empty buggy line', args: ['', 'return 0;', 3, 7, 2] },
      { label: 'Empty correct line', args: ['console.log(tmp);', '', 2, 5, 1] },
      { label: 'Already correct', args: ['while (lo < hi) {', 'while (lo < hi) {', 4, 4, 4] },
      { label: 'Case matters', args: ['Int Main() {', 'int main() {', 4, 4, 1] },
      { label: 'One character, replace is pricey', args: ['x', 'y', 2, 3, 9] },
      { label: 'Trap: deleting costs more than inserting', args: [trapLine, mutate(trapLine, 40), 1, 9, 2] },
      {
        label: 'Trap: replace costs more than delete + insert',
        args: [kit.string(400, 'abcd(){};'), kit.string(380, 'abcd(){};'), 2, 3, 7],
      },
      { label: 'Equal lengths, cheap replace', args: [kit.string(500, 'xyz'), kit.string(500, 'xyz'), 1000, 1000, 1] },
      { label: 'Large, nearly correct line', args: [mutate(longLine, 20), mutate(longLine, 20), 4, 3, 5] },
      { label: 'Large random lines', args: [kit.string(1000, CODE), kit.string(1000, CODE), 7, 5, 6] },
      { label: 'Large, very different lengths', args: [kit.string(1000, 'abc ;'), kit.string(40, 'abc ;'), 3, 1, 2] },
    ];
  },
};
