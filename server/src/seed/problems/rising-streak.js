export default {
  title: 'Rising Streak',
  slug: 'rising-streak',
  difficulty: 'Hard',
  topics: ['DP', 'Sorting/Searching'],
  companyTags: ['Google', 'Microsoft', 'Flipkart'],
  order: 21,
  description: `
Aarav took \`n\` mock aptitude tests this semester. \`scores[i]\` is his score in the \`i\`-th test, in the order he took them. The tests use negative marking, so a score can be below zero.

For his placement portfolio he wants to show a **rising streak**. He may delete some of the scores and keep the rest in their original order, and every kept score must be **strictly greater** than the kept score before it. Two equal scores in a row do not count as rising. A single kept score is a valid streak.

Return the **minimum number of scores** Aarav has to delete.
`,
  constraints: `
- \`1 <= scores.length <= 10^5\`
- \`-10^9 <= scores[i] <= 10^9\`
`,
  signature: { functionName: 'minDeletions', params: [{ name: 'scores', type: 'int[]' }], returnType: 'int' },
  examples: [
    {
      args: [[42, 35, 50, 61, 58, 70]],
      output: 2,
      explanation:
        'Delete `35` and `58` to keep `42, 50, 61, 70`. Keeping five scores is impossible, because `42, 35` and `61, 58` each force a deletion.',
    },
    {
      args: [[80, 80, 80]],
      output: 2,
      explanation: 'Equal scores are not rising, so only one of the three can stay.',
    },
    {
      args: [[-12, -3, 0, 25]],
      output: 0,
      explanation: 'The scores already rise strictly, so nothing has to go.',
    },
  ],
  hints: [
    'Deleting as few scores as possible is the same as keeping as many as possible. What do the kept scores form?',
    'A DP where `best[i]` is the longest rising streak ending at test `i` takes `O(n^2)`, which is too slow for `10^5` tests. Instead, for every length `k` remember the smallest score that can end a rising streak of length `k`; that list is always sorted.',
    'For each new score, binary search for the first entry that is `>=` the score and overwrite it, or append the score if there is none. Searching for the first entry `>` the score instead would let equal scores extend a streak.',
  ],
  solution: `
### Approach: longest strictly increasing subsequence with binary search

The kept scores form a strictly increasing subsequence, so the answer is \`n - L\`, where \`L\` is the length of the **longest strictly increasing subsequence**. The classic \`O(n^2)\` DP finds \`L\`, but a sorted helper array finds it in \`O(n log n)\`.

1. Maintain \`tails\`, where \`tails[k]\` is the smallest score that can end a strictly increasing subsequence of length \`k + 1\` among the scores seen so far. A smaller ending is always at least as good, because more future scores can follow it.
2. \`tails\` is strictly increasing, so for each score \`x\` binary search for the first index \`i\` with \`tails[i] >= x\` (a lower bound).
3. If no such index exists, \`x\` extends the longest subsequence: append it. Otherwise \`x\` is a better ending for length \`i + 1\`: set \`tails[i] = x\`.
4. At the end, \`L = tails.length\` and the answer is \`n - L\`.

Using the lower bound is what enforces "strictly": a repeated score lands on its own copy and overwrites it, so equal scores never make \`tails\` longer.

**Complexity:** \`O(n log n)\` time and \`O(n)\` extra space.

**Retry tip:** the upper bound (\`upper_bound\`, \`bisect_right\`) finds the longest **non-decreasing** subsequence instead, which lets equal scores stay. For \`scores = [5, 5, 5]\` that version returns \`0\`, but the correct answer is \`2\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int minDeletions(vector<int>& scores) {
        // tails[k] = smallest score that can end a strictly rising streak of length k + 1
        vector<int> tails;
        for (int x : scores) {
            auto it = lower_bound(tails.begin(), tails.end(), x);  // first tail >= x
            if (it == tails.end()) tails.push_back(x);
            else *it = x;
        }
        return (int) scores.size() - (int) tails.size();
    }
};
`,
    java: `
class Solution {
    public int minDeletions(int[] scores) {
        // tails[k] = smallest score that can end a strictly rising streak of length k + 1
        int[] tails = new int[scores.length];
        int len = 0;
        for (int x : scores) {
            // Lower bound: the first tail >= x.
            int lo = 0, hi = len;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < x) lo = mid + 1;
                else hi = mid;
            }
            tails[lo] = x;
            if (lo == len) len++;
        }
        return scores.length - len;
    }
}
`,
    python: `
class Solution:
    def minDeletions(self, scores: List[int]) -> int:
        # tails[k] = smallest score that can end a strictly rising streak of length k + 1
        tails = []
        for x in scores:
            i = bisect_left(tails, x)  # first tail >= x
            if i == len(tails):
                tails.append(x)
            else:
                tails[i] = x
        return len(scores) - len(tails)
`,
    javascript: `
/**
 * @param {number[]} scores
 * @return {number}
 */
var minDeletions = function (scores) {
  // tails[k] = smallest score that can end a strictly rising streak of length k + 1
  const tails = [];
  for (const x of scores) {
    // Lower bound: the first tail >= x.
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return scores.length - tails.length;
};
`,
  },
  reference(scores) {
    const tails = [];
    for (const x of scores) {
      let lo = 0;
      let hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (tails[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      tails[lo] = x;
    }
    return scores.length - tails.length;
  },
  tests(kit) {
    return [
      { label: 'Single test', args: [[73]] },
      { label: 'Already rising', args: [kit.distinct(60, -500, 500).sort((x, y) => x - y)] },
      { label: 'Trap: all scores equal', args: [Array(300).fill(64)] },
      { label: 'Strictly falling', args: [Array.from({ length: 200 }, (_, i) => 1000 - 3 * i)] },
      { label: 'Trap: rising plateaus', args: [Array.from({ length: 240 }, (_, i) => Math.floor(i / 3) * 5)] },
      {
        label: 'Negative marking extremes',
        args: [[1000000000, -1000000000, 0, -1000000000, 999999999, 1000000000, -999999999]],
      },
      { label: 'Zigzag', args: [Array.from({ length: 400 }, (_, i) => (i % 2 === 0 ? i : 1000 - i))] },
      {
        label: 'Falling half, then rising half',
        args: [[...Array.from({ length: 150 }, (_, i) => 900 - 2 * i), ...Array.from({ length: 150 }, (_, i) => 600 + i)]],
      },
      { label: 'Rising with noise', args: [Array.from({ length: 5000 }, (_, i) => 10 * i + kit.int(-80, 80))] },
      { label: 'Large random, many repeats', args: [kit.array(20000, 0, 999)] },
    ];
  },
};
