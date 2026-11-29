export default {
  title: 'Target Subsets',
  slug: 'target-subsets',
  difficulty: 'Medium',
  topics: ['Recursion'],
  companyTags: ['Amazon', 'TCS', 'Wipro'],
  order: 15,
  description: `
The coding club's **Comeback Challenge** is back. Every practice contest you re-attempt earns a fixed number of bonus points, \`scores[i]\`, and no two contests are worth the same. To unlock the Comeback badge, you must collect **exactly** \`target\` bonus points by re-attempting some of the contests, each at most once.

Before choosing, you want to see every option. A selection is described by the list of its scores. Return all the different selections whose scores add up to exactly \`target\`, or an empty array if there are none.

The order of the selections does not matter, and neither does the order of the scores inside a selection (listing each one in increasing order reads best).
`,
  constraints: `
- \`1 <= scores.length <= 20\`
- \`1 <= scores[i] <= 10^4\`
- All values in \`scores\` are distinct
- \`1 <= target <= 2 * 10^5\`
- The answer contains at most \`2000\` selections
`,
  signature: {
    functionName: 'targetSubsets',
    params: [
      { name: 'scores', type: 'int[]' },
      { name: 'target', type: 'int' },
    ],
    returnType: 'int[][]',
  },
  compareMode: 'unordered-deep',
  examples: [
    {
      args: [[8, 3, 5, 2, 6], 11],
      output: [[2, 3, 6], [3, 8], [5, 6]],
      explanation: 'Exactly three selections add up to 11: 2 + 3 + 6, 3 + 8 and 5 + 6.',
    },
    {
      args: [[12, 7, 9], 5],
      output: [],
      explanation: 'Every contest is worth more than 5 points, so no selection works.',
    },
    {
      args: [[4, 1, 10], 15],
      output: [[1, 4, 10]],
      explanation: 'The only way to reach 15 is to re-attempt all three contests.',
    },
  ],
  hints: [
    'Every score is either in the selection or not. Explore these choices recursively, carrying how many points are still missing.',
    'Sort the scores first and only pick scores to the right of the last one picked, so each selection is built exactly once. Once the next score is bigger than what is missing, every later score is too: stop the loop.',
    'Precompute suffix sums as well: if all the remaining scores together are less than what is missing, no branch from here can succeed. When the missing amount hits `0`, record a copy of the current selection.',
  ],
  solution: `
### Approach: backtracking on sorted scores with two prunes

1. Sort \`scores\` in increasing order and precompute \`suffix[i] = scores[i] + ... + scores[n - 1]\`.
2. Recurse with \`(start, need)\`: the scores before \`start\` are already decided, and \`need\` points are still missing. Start with \`(0, target)\`.
3. If \`need == 0\`, record a copy of the current selection. Adding more scores would overshoot, because all scores are positive, so return.
4. Otherwise try every \`j >= start\` as the next score. Stop the loop as soon as \`scores[j] > need\` (later scores are even bigger) or \`suffix[j] < need\` (even taking every remaining score falls short, and that only gets worse for larger \`j\`).
5. For each allowed \`j\`, append \`scores[j]\`, recurse with \`(j + 1, need - scores[j])\`, then remove it again.

Picking only increasing indices builds every selection exactly once, already in increasing order.

**Complexity:** \`O(2^n · n)\` time in the worst case, but the two prunes cut the search to a small part of it for targets that are small, or close to the total. The extra space is \`O(n)\` for the recursion besides the output.

**Retry tip:** breaking out of the loop on a too-big score only works after sorting. Without sorting, \`scores = [5,1,2]\` with \`target = 3\` returns \`[]\`, because the loop stops at \`5\` before ever trying \`1\` and \`2\`; the answer is \`[[1,2]]\`. Also store a **copy** of the current selection, not the shared list itself, or every saved selection ends up empty.
`,
  solutionCode: {
    cpp: `
class Solution {
    vector<int> s, suffix, cur;
    vector<vector<int>> found;

    void pick(int start, int need) {
        if (need == 0) {
            found.push_back(cur);
            return;
        }
        for (int j = start; j < (int)s.size(); j++) {
            // Sorted order: once a score is too big, or the rest can't reach need, stop.
            if (s[j] > need || suffix[j] < need) break;
            cur.push_back(s[j]);
            pick(j + 1, need - s[j]);
            cur.pop_back();
        }
    }

public:
    vector<vector<int>> targetSubsets(vector<int>& scores, int target) {
        s = scores;
        sort(s.begin(), s.end());
        int n = s.size();
        suffix.assign(n + 1, 0);  // suffix[i] = s[i] + ... + s[n - 1]
        for (int i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + s[i];
        pick(0, target);
        return found;
    }
};
`,
    java: `
class Solution {
    private int[] s, suffix, cur;
    private int size;
    private final List<int[]> found = new ArrayList<>();

    private void pick(int start, int need) {
        if (need == 0) {
            found.add(Arrays.copyOf(cur, size));
            return;
        }
        for (int j = start; j < s.length; j++) {
            // Sorted order: once a score is too big, or the rest can't reach need, stop.
            if (s[j] > need || suffix[j] < need) break;
            cur[size++] = s[j];
            pick(j + 1, need - s[j]);
            size--;
        }
    }

    public int[][] targetSubsets(int[] scores, int target) {
        s = scores.clone();
        Arrays.sort(s);
        int n = s.length;
        suffix = new int[n + 1]; // suffix[i] = s[i] + ... + s[n - 1]
        for (int i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + s[i];
        cur = new int[n];
        pick(0, target);
        return found.toArray(new int[0][]);
    }
}
`,
    python: `
class Solution:
    def targetSubsets(self, scores: List[int], target: int) -> List[List[int]]:
        s = sorted(scores)
        n = len(s)
        suffix = [0] * (n + 1)  # suffix[i] = s[i] + ... + s[n - 1]
        for i in range(n - 1, -1, -1):
            suffix[i] = suffix[i + 1] + s[i]
        found, cur = [], []

        def pick(start: int, need: int) -> None:
            if need == 0:
                found.append(cur[:])  # store a copy, cur keeps changing
                return
            for j in range(start, n):
                # Sorted order: once a score is too big, or the rest can't reach need, stop.
                if s[j] > need or suffix[j] < need:
                    break
                cur.append(s[j])
                pick(j + 1, need - s[j])
                cur.pop()

        pick(0, target)
        return found
`,
    javascript: `
/**
 * @param {number[]} scores
 * @param {number} target
 * @return {number[][]}
 */
var targetSubsets = function (scores, target) {
  const s = [...scores].sort((a, b) => a - b);
  const n = s.length;
  const suffix = new Array(n + 1).fill(0); // suffix[i] = s[i] + ... + s[n - 1]
  for (let i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + s[i];
  const found = [];
  const cur = [];
  const pick = (start, need) => {
    if (need === 0) {
      found.push([...cur]); // store a copy, cur keeps changing
      return;
    }
    for (let j = start; j < n; j++) {
      // Sorted order: once a score is too big, or the rest can't reach need, stop.
      if (s[j] > need || suffix[j] < need) break;
      cur.push(s[j]);
      pick(j + 1, need - s[j]);
      cur.pop();
    }
  };
  pick(0, target);
  return found;
};
`,
  },
  reference(scores, target) {
    const s = [...scores].sort((a, b) => a - b);
    const n = s.length;
    const suffix = new Array(n + 1).fill(0);
    for (let i = n - 1; i >= 0; i -= 1) suffix[i] = suffix[i + 1] + s[i];
    const found = [];
    const cur = [];
    const pick = (start, need) => {
      if (need === 0) {
        found.push([...cur]);
        return;
      }
      for (let j = start; j < n; j += 1) {
        if (s[j] > need || suffix[j] < need) break;
        cur.push(s[j]);
        pick(j + 1, need - s[j]);
        cur.pop();
      }
    };
    pick(0, target);
    return found;
  },
  tests(kit) {
    const sum = (arr) => arr.reduce((a, b) => a + b, 0);
    const range = (lo, hi) => Array.from({ length: hi - lo }, (_, i) => lo + i);

    const allNeeded = kit.distinct(20, 1, 10000);

    // The target is everything except a couple of scores, so the answers mirror small subsets.
    const leaveOut = (() => {
      const scores = kit.distinct(20, 1, 10000);
      return [scores, sum(scores) - scores[0] - scores[1]];
    })();

    // The target is the sum of four random scores.
    const fourPicks = (() => {
      const scores = kit.distinct(20, 1, 10000);
      return [scores, sum(kit.shuffle([...scores]).slice(0, 4))];
    })();

    const powers = Array.from({ length: 14 }, (_, i) => 2 ** i);
    const evenScores = kit.distinct(20, 1, 5000).map((v) => 2 * v);

    return [
      { label: 'Single score hits the target', args: [[7], 7] },
      { label: 'Single score misses', args: [[3], 10] },
      { label: 'Every score is too big', args: [[15, 40, 22, 31], 12] },
      { label: 'Trap: unsorted scores', args: [[50, 3, 9, 1, 7, 2], 10] },
      { label: 'Every score is needed', args: [allNeeded, sum(allNeeded)] },
      { label: 'All but two scores', args: leaveOut },
      { label: 'Even scores, odd target', args: [evenScores, sum(evenScores) - 1] },
      { label: 'Powers of two: one way only', args: [kit.shuffle(powers), kit.int(1, 2 ** 14 - 1)] },
      { label: 'Small target, scores 1 to 20', args: [kit.shuffle(range(1, 21)), 25] },
      { label: 'Many answers, scores 1 to 20', args: [kit.shuffle(range(1, 21)), 40] },
      { label: 'Random scores, four picks', args: fourPicks },
    ];
  },
};
