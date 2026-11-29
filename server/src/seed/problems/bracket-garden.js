export default {
  title: 'Bracket Garden',
  slug: 'bracket-garden',
  difficulty: 'Medium',
  topics: ['Recursion'],
  companyTags: ['Zoho', 'Microsoft', 'Capgemini'],
  order: 14,
  description: `
For the placement fest, the coding club is planting a **bracket garden**: a straight row of \`2n\` hedge pieces. A \`(\` piece starts a new flower bed, and a \`)\` piece closes the most recently started bed that is still open. Beds may be planted inside other beds, but the club's sprinkler pipes only reach \`d\` levels deep.

Formally, a design is a string of length \`2n\` made only of \`(\` and \`)\`. Read it from left to right, adding \`1\` for every \`(\` and subtracting \`1\` for every \`)\`. The design is **valid** when this running count never drops below \`0\` and ends at exactly \`0\` (no bed is closed before it is opened, and every bed gets closed). The largest value the running count reaches is the design's **depth**.

Given \`n\` and \`d\`, return every valid design with exactly \`n\` beds whose depth is **at most** \`d\`. Each design must appear exactly once; the designs may be returned in any order.
`,
  constraints: `
- \`1 <= n <= 8\`
- \`1 <= d <= 8\`
`,
  signature: {
    functionName: 'bracketGarden',
    params: [
      { name: 'n', type: 'int' },
      { name: 'd', type: 'int' },
    ],
    returnType: 'string[]',
  },
  compareMode: 'unordered',
  examples: [
    {
      args: [3, 2],
      output: ['(()())', '(())()', '()(())', '()()()'],
      explanation: 'There are 5 valid designs with 3 beds. Only "((()))" reaches depth 3, so it is left out.',
    },
    {
      args: [2, 1],
      output: ['()()'],
      explanation: 'With depth 1, no bed may sit inside another one, so "(())" is not allowed.',
    },
    {
      args: [2, 5],
      output: ['(())', '()()'],
      explanation: 'The limit can be larger than anything 2 beds can reach, so both valid designs count.',
    },
  ],
  hints: [
    'Build the design one piece at a time and remember two numbers: how many beds you have started so far, and how many are open right now.',
    'You may add `(` while fewer than `n` beds have been started and fewer than `d` are open. You may add `)` while at least one bed is open.',
    'With these two rules every branch ends in a valid design of length `2n`, so you never need to generate a string and then check it. Record the string when its length reaches `2n`, and undo the last piece when you return from a branch.',
  ],
  solution: `
### Approach: backtracking with two counters

1. Grow the design from left to right, keeping \`opened\` (beds started so far) and \`depth\` (beds open right now).
2. When the design has \`2n\` pieces, record it and return.
3. If \`opened < n\` and \`depth < d\`, add \`(\` and recurse with \`opened + 1\` and \`depth + 1\`.
4. If \`depth > 0\`, add \`)\` and recurse with \`depth - 1\`.
5. Remove the piece you added after each recursive call, so the shared buffer is ready for the next branch.

The rules keep the running count between \`0\` and \`d\` at every step, and a design of length \`2n\` with at most \`n\` openings and a non-negative count must have exactly \`n\` of each piece. So every recorded design is valid, and no valid design is missed because both choices are tried whenever they are allowed. Trying \`(\` before \`)\` even produces the designs in sorted order.

**Complexity:** a branch never gets stuck, so each of the \`R\` answers costs \`O(n)\` steps to build and copy: \`O(n · R)\` time, where \`R\` is at most \`1430\` for \`n = 8\`. The recursion uses \`O(n)\` extra space besides the output.

**Retry tip:** the classic slip is an off-by-one on the depth, such as allowing \`(\` while \`depth <= d\`. That lets the garden reach depth \`d + 1\`: for \`n = 2, d = 1\` it wrongly adds \`"(())"\`, while the answer is only \`["()()"]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
    vector<string> designs;
    string cur;

    void grow(int n, int d, int opened, int depth) {
        if ((int)cur.size() == 2 * n) {
            designs.push_back(cur);
            return;
        }
        if (opened < n && depth < d) {  // start a new bed, staying within d levels
            cur.push_back('(');
            grow(n, d, opened + 1, depth + 1);
            cur.pop_back();
        }
        if (depth > 0) {  // close the innermost open bed
            cur.push_back(')');
            grow(n, d, opened, depth - 1);
            cur.pop_back();
        }
    }

public:
    vector<string> bracketGarden(int n, int d) {
        grow(n, d, 0, 0);
        return designs;
    }
};
`,
    java: `
class Solution {
    private final List<String> designs = new ArrayList<>();
    private final StringBuilder cur = new StringBuilder();

    private void grow(int n, int d, int opened, int depth) {
        if (cur.length() == 2 * n) {
            designs.add(cur.toString());
            return;
        }
        if (opened < n && depth < d) { // start a new bed, staying within d levels
            cur.append('(');
            grow(n, d, opened + 1, depth + 1);
            cur.deleteCharAt(cur.length() - 1);
        }
        if (depth > 0) { // close the innermost open bed
            cur.append(')');
            grow(n, d, opened, depth - 1);
            cur.deleteCharAt(cur.length() - 1);
        }
    }

    public List<String> bracketGarden(int n, int d) {
        grow(n, d, 0, 0);
        return designs;
    }
}
`,
    python: `
class Solution:
    def bracketGarden(self, n: int, d: int) -> List[str]:
        designs, cur = [], []

        def grow(opened: int, depth: int) -> None:
            if len(cur) == 2 * n:
                designs.append("".join(cur))
                return
            if opened < n and depth < d:  # start a new bed, staying within d levels
                cur.append("(")
                grow(opened + 1, depth + 1)
                cur.pop()
            if depth > 0:  # close the innermost open bed
                cur.append(")")
                grow(opened, depth - 1)
                cur.pop()

        grow(0, 0)
        return designs
`,
    javascript: `
/**
 * @param {number} n
 * @param {number} d
 * @return {string[]}
 */
var bracketGarden = function (n, d) {
  const designs = [];
  const cur = [];
  const grow = (opened, depth) => {
    if (cur.length === 2 * n) {
      designs.push(cur.join(''));
      return;
    }
    if (opened < n && depth < d) {
      // start a new bed, staying within d levels
      cur.push('(');
      grow(opened + 1, depth + 1);
      cur.pop();
    }
    if (depth > 0) {
      // close the innermost open bed
      cur.push(')');
      grow(opened, depth - 1);
      cur.pop();
    }
  };
  grow(0, 0);
  return designs;
};
`,
  },
  reference(n, d) {
    const designs = [];
    const grow = (cur, opened, depth) => {
      if (cur.length === 2 * n) {
        designs.push(cur);
        return;
      }
      if (opened < n && depth < d) grow(`${cur}(`, opened + 1, depth + 1);
      if (depth > 0) grow(`${cur})`, opened, depth - 1);
    };
    grow('', 0, 0);
    return designs;
  },
  tests() {
    return [
      { label: 'Single bed', args: [1, 1] },
      { label: 'Trap: only flat designs allowed', args: [3, 1] },
      { label: 'Only the deepest design is cut', args: [4, 3] },
      { label: 'Limit far above what n can reach', args: [5, 8] },
      { label: 'Limit exactly n', args: [6, 6] },
      { label: 'Many beds, depth 1', args: [8, 1] },
      { label: 'Many beds, depth 2', args: [8, 2] },
      { label: 'Many beds, depth 3', args: [8, 3] },
      { label: 'Seven beds, depth 4', args: [7, 4] },
      { label: 'Biggest garden, no real limit', args: [8, 8] },
    ];
  },
};
