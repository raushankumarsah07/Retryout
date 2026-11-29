export default {
  title: 'Climb the Retry Ladder',
  slug: 'climb-the-retry-ladder',
  difficulty: 'Easy',
  topics: ['DP'],
  companyTags: ['TCS', 'Wipro', 'Amazon'],
  order: 16,
  description: `
For the campus fest, the coding club has built a **Retry Ladder**: a ladder with rungs numbered \`1\` to \`n\` from the bottom, where every rung stands for one more attempt at a tough problem. Kabir starts on the ground (position \`0\`), and every move takes him either **one rung** or **two rungs** higher.

A few rungs are cracked and cannot hold any weight. Their numbers are listed in \`broken\` (distinct values, in no particular order). Kabir must never step on a broken rung, but jumping over one with a two-rung move is fine.

A **climb** is a sequence of moves that starts on the ground and ends exactly on rung \`n\` without ever touching a broken rung. Two climbs are different if their sequences of moves are different.

Return the number of different climbs. If rung \`n\` itself is broken, the answer is \`0\`.
`,
  constraints: `
- \`1 <= n <= 70\`
- \`0 <= broken.length <= n\`
- \`1 <= broken[i] <= n\`
- All values in \`broken\` are distinct
- The answer always fits in a signed 64-bit integer
`,
  signature: {
    functionName: 'climbWays',
    params: [
      { name: 'n', type: 'int' },
      { name: 'broken', type: 'int[]' },
    ],
    returnType: 'long',
  },
  examples: [
    {
      args: [5, []],
      output: 8,
      explanation:
        'Nothing is broken, so every mix of 1-rung and 2-rung moves that adds up to 5 works, such as 1+1+1+1+1, 1+2+2 or 2+1+2. There are 8 of them.',
    },
    {
      args: [7, [5, 3]],
      output: 2,
      explanation:
        'With rungs 3 and 5 broken, every climb must finish 2 -> 4 -> 6 -> 7. Rung 2 can be reached in 2 ways (0 -> 1 -> 2 or 0 -> 2), so there are 2 climbs.',
    },
    {
      args: [6, [3, 4]],
      output: 0,
      explanation: 'Rungs 3 and 4 are both broken and one move covers at most two rungs, so nobody can get past rung 2.',
    },
  ],
  hints: [
    'Look at the final move of a climb that ends on rung `i`. Where could Kabir have been standing just before it?',
    'Let `ways[i]` be the number of climbs that end on rung `i`. For a rung that is not broken, `ways[i] = ways[i - 1] + ways[i - 2]`. What should `ways[i]` be for a broken rung, and what is `ways[0]`?',
    'Fill `ways` from the ground up with `ways[0] = 1` and `ways[i] = 0` for every broken rung. The counts grow like Fibonacci numbers, so keep them in a 64-bit type.',
  ],
  solution: `
### Approach: count the climbs rung by rung

Every climb that ends on rung \`i\` makes its last move either from rung \`i - 1\` (a 1-rung move) or from rung \`i - 2\` (a 2-rung move). The two groups never overlap, so their counts simply add up.

1. Mark the broken rungs in a boolean array (or a set), so the order of \`broken\` does not matter.
2. Let \`ways[i]\` be the number of climbs that end on rung \`i\`. Set \`ways[0] = 1\` (Kabir is already on the ground) and treat \`ways[-1]\` as \`0\`.
3. For \`i = 1..n\`: if rung \`i\` is broken, \`ways[i] = 0\`, because no climb may touch it. Otherwise \`ways[i] = ways[i - 1] + ways[i - 2]\`.
4. Return \`ways[n]\`.

Plain recursion without memoization recomputes the same rungs again and again and needs around \`10^14\` calls for \`n = 70\`. The table computes every rung exactly once.

**Complexity:** \`O(n + broken.length)\` time and \`O(n)\` space.

**Retry tip:** with nothing broken the answers are Fibonacci numbers, and they outgrow a 32-bit \`int\` quickly: \`n = 46, broken = []\` has \`2971215073\` climbs, more than \`2^31 - 1\`. Use \`long long\` / \`long\` for the whole table, not only for the return value.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    long long climbWays(int n, vector<int>& broken) {
        vector<bool> isBroken(n + 1, false);
        for (int b : broken) isBroken[b] = true;
        // ways[i] = number of climbs that end on rung i (64-bit: Fibonacci-sized)
        vector<long long> ways(n + 1, 0);
        ways[0] = 1;
        for (int i = 1; i <= n; i++) {
            if (isBroken[i]) continue;
            ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);
        }
        return ways[n];
    }
};
`,
    java: `
class Solution {
    public long climbWays(int n, int[] broken) {
        boolean[] isBroken = new boolean[n + 1];
        for (int b : broken) isBroken[b] = true;
        // ways[i] = number of climbs that end on rung i (long: Fibonacci-sized)
        long[] ways = new long[n + 1];
        ways[0] = 1;
        for (int i = 1; i <= n; i++) {
            if (isBroken[i]) continue;
            ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);
        }
        return ways[n];
    }
}
`,
    python: `
class Solution:
    def climbWays(self, n: int, broken: List[int]) -> int:
        is_broken = set(broken)
        # ways[i] = number of climbs that end on rung i
        ways = [0] * (n + 1)
        ways[0] = 1
        for i in range(1, n + 1):
            if i in is_broken:
                continue
            ways[i] = ways[i - 1] + (ways[i - 2] if i >= 2 else 0)
        return ways[n]
`,
    javascript: `
/**
 * @param {number} n
 * @param {number[]} broken
 * @return {number}
 */
var climbWays = function (n, broken) {
  const isBroken = new Array(n + 1).fill(false);
  for (const b of broken) isBroken[b] = true;
  // ways[i] = number of climbs that end on rung i (stays below 2^53 for n <= 70)
  const ways = new Array(n + 1).fill(0);
  ways[0] = 1;
  for (let i = 1; i <= n; i += 1) {
    if (isBroken[i]) continue;
    ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);
  }
  return ways[n];
};
`,
  },
  reference(n, broken) {
    const isBroken = new Set(broken);
    const ways = new Array(n + 1).fill(0);
    ways[0] = 1;
    for (let i = 1; i <= n; i += 1) {
      if (!isBroken.has(i)) ways[i] = ways[i - 1] + (i >= 2 ? ways[i - 2] : 0);
    }
    return ways[n];
  },
  tests(kit) {
    const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    // Broken rungs below the top with no two adjacent, so at least one climb survives.
    const scattered = (n, count) => {
      const picked = new Set();
      while (picked.size < count) {
        const r = kit.int(2, n - 1);
        if (!picked.has(r) && !picked.has(r - 1) && !picked.has(r + 1)) picked.add(r);
      }
      return kit.shuffle([...picked]);
    };
    return [
      { label: 'Single rung', args: [1, []] },
      { label: 'Single rung, broken', args: [1, [1]] },
      { label: 'Top rung broken', args: [12, kit.shuffle([12, 5])] },
      { label: 'First rung broken', args: [15, [1]] },
      { label: 'Two broken rungs in a row', args: [40, kit.shuffle([31, 9, 22, 23])] },
      { label: 'Every even rung broken', args: [69, kit.shuffle(range(1, 34).map((k) => 2 * k))] },
      { label: 'Answer just fits in 32 bits', args: [45, []] },
      { label: 'Trap: answer exceeds 32 bits', args: [46, []] },
      { label: 'Tallest ladder, nothing broken', args: [70, []] },
      { label: 'Tallest ladder, scattered broken rungs', args: [70, scattered(70, 5)] },
      { label: 'Every rung broken', args: [70, kit.shuffle(range(1, 70))] },
    ];
  },
};
