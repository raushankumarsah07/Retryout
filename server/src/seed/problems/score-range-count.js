export default {
  title: 'Score Range Count',
  slug: 'score-range-count',
  difficulty: 'Easy',
  topics: ['Sorting/Searching'],
  companyTags: ['TCS', 'Cognizant', 'Capgemini'],
  order: 22,
  description: `
The results of the campus aptitude round are out. The placement cell keeps every student's score in a list \`scores\`, sorted in **non-decreasing** order. Scores can be negative because of negative marking, and the list is empty if nobody turned up.

Each recruiter announces a shortlisting band \`[lo, hi]\`: a student is shortlisted when \`lo <= score <= hi\` (both ends inclusive).

Return the **number of shortlisted students**. If \`lo > hi\`, the band is empty and the answer is \`0\`.
`,
  constraints: `
- \`0 <= scores.length <= 10^5\`
- \`-10^9 <= scores[i] <= 10^9\`
- \`scores\` is sorted in non-decreasing order
- \`-10^9 <= lo, hi <= 10^9\`
`,
  signature: {
    functionName: 'countInRange',
    params: [
      { name: 'scores', type: 'int[]' },
      { name: 'lo', type: 'int' },
      { name: 'hi', type: 'int' },
    ],
    returnType: 'int',
  },
  examples: [
    {
      args: [[35, 48, 48, 52, 60, 71, 71, 71, 90], 48, 71],
      output: 7,
      explanation: 'Both `48`s, `52`, `60` and all three `71`s are inside the band. Only `35` and `90` miss it.',
    },
    {
      args: [[10, 20, 30], 25, 15],
      output: 0,
      explanation: 'Here `lo > hi`, so the band is empty and nobody is shortlisted.',
    },
    {
      args: [[-5, -5, 0, 3, 3, 3], -5, -5],
      output: 2,
      explanation: 'A band can be a single score: exactly the two students who scored `-5` are shortlisted.',
    },
  ],
  hints: [
    'The list is sorted, so the shortlisted scores form one contiguous block. You only need to find where that block starts and where it ends.',
    'Binary search for the first index whose score is `>= lo`, and separately for the first index whose score is `> hi`. Mind the difference between `>=` and `>`.',
    'The answer is the second index minus the first. Handle `lo > hi` separately: there the second index can come before the first and the difference would be negative.',
  ],
  solution: `
### Approach: two binary searches (lower and upper bound)

Because \`scores\` is sorted, the scores inside \`[lo, hi]\` sit next to each other. Two binary searches find the edges of that block.

1. If \`lo > hi\`, return \`0\` right away.
2. \`left\` = the first index with \`scores[left] >= lo\` (the **lower bound** of \`lo\`), or \`n\` if there is none.
3. \`right\` = the first index with \`scores[right] > hi\` (the **upper bound** of \`hi\`), or \`n\` if there is none.
4. Every index in \`[left, right)\` holds a shortlisted score and no other index does, so the answer is \`right - left\`.

Both searches run the usual "find the first index where a condition becomes true" loop: \`scores[mid] < lo\` for the lower bound and \`scores[mid] <= hi\` for the upper bound decide whether to move right. C++ has \`lower_bound\`/\`upper_bound\` and Python has \`bisect_left\`/\`bisect_right\` for exactly this.

A linear scan also gives the right count, but it reads all \`n\` scores for every band. With binary search, each band costs \`O(log n)\`, which matters when the same sorted list answers many recruiters.

**Complexity:** \`O(log n)\` time and \`O(1)\` extra space.

**Retry tip:** mixing up the two bounds drops students who sit exactly on a cutoff. For \`scores = [48, 48, 52]\`, \`lo = 48\`, \`hi = 52\` the answer is \`3\`. Searching for the first score \`> lo\` gives \`1\`, and searching for the first score \`>= hi\` gives \`2\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int countInRange(vector<int>& scores, int lo, int hi) {
        if (lo > hi) return 0;
        // The scores in [left, right) are exactly the ones inside [lo, hi].
        auto left = lower_bound(scores.begin(), scores.end(), lo);   // first score >= lo
        auto right = upper_bound(scores.begin(), scores.end(), hi);  // first score > hi
        return (int) (right - left);
    }
};
`,
    java: `
class Solution {
    public int countInRange(int[] scores, int lo, int hi) {
        if (lo > hi) return 0;
        // The scores at indices [left, right) are exactly the ones inside [lo, hi].
        int left = countBelow(scores, lo);       // first score >= lo
        int right = countBelow(scores, hi + 1);  // first score >= hi + 1, i.e. > hi
        return right - left;
    }

    // Number of scores strictly less than x, which is also the first index with a score >= x.
    private int countBelow(int[] scores, int x) {
        int l = 0, r = scores.length;
        while (l < r) {
            int mid = (l + r) >>> 1;
            if (scores[mid] < x) l = mid + 1;
            else r = mid;
        }
        return l;
    }
}
`,
    python: `
class Solution:
    def countInRange(self, scores: List[int], lo: int, hi: int) -> int:
        if lo > hi:
            return 0
        # The scores at indices [left, right) are exactly the ones inside [lo, hi].
        left = bisect_left(scores, lo)    # first score >= lo
        right = bisect_right(scores, hi)  # first score > hi
        return right - left
`,
    javascript: `
/**
 * @param {number[]} scores
 * @param {number} lo
 * @param {number} hi
 * @return {number}
 */
var countInRange = function (scores, lo, hi) {
  if (lo > hi) return 0;
  // Number of scores strictly less than x, which is also the first index with a score >= x.
  const countBelow = (x) => {
    let l = 0;
    let r = scores.length;
    while (l < r) {
      const mid = (l + r) >> 1;
      if (scores[mid] < x) l = mid + 1;
      else r = mid;
    }
    return l;
  };
  // The scores at indices [left, right) are exactly the ones inside [lo, hi].
  return countBelow(hi + 1) - countBelow(lo);
};
`,
  },
  reference(scores, lo, hi) {
    let count = 0;
    for (const s of scores) if (lo <= s && s <= hi) count += 1;
    return count;
  },
  tests(kit) {
    const sorted = (arr) => arr.sort((x, y) => x - y);
    return [
      { label: 'No scores at all', args: [[], -100, 100] },
      { label: 'Single score inside the band', args: [[57], 50, 60] },
      { label: 'Single score outside the band', args: [[57], 58, 90] },
      { label: 'Band covers everyone', args: [sorted(kit.array(40, -1000, 1000)), -1000000000, 1000000000] },
      { label: 'Trap: lo greater than hi', args: [sorted(kit.array(60, 0, 100)), 70, 30] },
      {
        label: 'Trap: duplicates on both cutoffs',
        args: [[12, 40, 40, 40, 40, 40, 41, 45, 50, 60, 60, 60, 60, 61, 75], 40, 60],
      },
      { label: 'Band falls into a gap', args: [[10, 20, 30, 70, 80], 31, 69] },
      { label: 'Band below every score', args: [sorted(kit.array(30, 500, 900)), -50, 499] },
      { label: 'Band above every score', args: [sorted(kit.array(30, 500, 900)), 901, 5000] },
      {
        label: 'Extreme values',
        args: [[-1000000000, -1000000000, 0, 1000000000, 1000000000], -1000000000, -1000000000],
      },
      { label: 'Large, heavy repeats', args: [sorted(kit.array(15000, 0, 100)), 37, 37] },
      { label: 'Large random band', args: [sorted(kit.array(8000, -100000, 100000)), -31337, 42424] },
    ];
  },
};
