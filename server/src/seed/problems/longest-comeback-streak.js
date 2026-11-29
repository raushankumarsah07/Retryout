export default {
  title: 'Longest Comeback Streak',
  slug: 'longest-comeback-streak',
  difficulty: 'Easy',
  topics: ['Arrays'],
  companyTags: ['TCS', 'Infosys', 'Amazon'],
  order: 1,
  description: `
Riya is preparing for placements and logs the result of every mock test she takes: \`1\` if she passed and \`0\` if she failed.

A **comeback streak** is a block of consecutive passes that starts right after a failed test. Passes at the very beginning of the log (before her first failure) are not a comeback, because she had nothing to come back from yet.

Given the array \`results\`, return the length of Riya's **longest comeback streak**. If she never passed a test after failing one, return \`0\`.
`,
  constraints: `
- \`1 <= results.length <= 10^5\`
- \`results[i]\` is either \`0\` or \`1\`
`,
  signature: { functionName: 'longestComeback', params: [{ name: 'results', type: 'int[]' }], returnType: 'int' },
  examples: [
    {
      args: [[1, 1, 0, 1, 1, 1, 0, 1]],
      output: 3,
      explanation:
        'The opening run [1,1] happens before any failure, so it does not count. After the first 0 she passes 3 tests in a row, and after the second 0 she passes 1. The longest comeback is 3.',
    },
    { args: [[1, 1, 1]], output: 0, explanation: 'She never failed, so there is no comeback streak.' },
    {
      args: [[0, 0, 1, 0, 1, 1]],
      output: 2,
      explanation: 'The comeback streaks have lengths 1 and 2.',
    },
  ],
  hints: [
    'Passes that happen before the first 0 can never be part of a comeback. Where can the first comeback streak start?',
    'Walk through the array once while tracking the length of the current run of 1s.',
    'Reset the run to 0 on every failure, and only update the best answer once you have seen at least one failure.',
  ],
  solution: `
### Approach: one pass with a "seen a failure" flag

Every maximal block of 1s is preceded either by the start of the array or by a 0. Only the block at the very start lacks a preceding 0, so the answer is the longest block of 1s **after the first 0**.

1. Keep \`run\` (length of the current block of 1s), \`best\`, and a flag \`seenFail\`.
2. On a \`0\`: set \`seenFail = true\` and reset \`run = 0\`.
3. On a \`1\` after a failure: increase \`run\` and update \`best\`.

**Complexity:** \`O(n)\` time and \`O(1)\` extra space.

**Retry tip:** the common mistake is returning the longest run of 1s overall. Test \`[1,1,1,0,1]\`: the answer is 1, not 3.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int longestComeback(vector<int>& results) {
        int best = 0, run = 0;
        bool seenFail = false;
        for (int r : results) {
            if (r == 0) {
                seenFail = true;
                run = 0;
            } else if (seenFail) {
                run++;
                best = max(best, run);
            }
        }
        return best;
    }
};
`,
    java: `
class Solution {
    public int longestComeback(int[] results) {
        int best = 0, run = 0;
        boolean seenFail = false;
        for (int r : results) {
            if (r == 0) {
                seenFail = true;
                run = 0;
            } else if (seenFail) {
                run++;
                best = Math.max(best, run);
            }
        }
        return best;
    }
}
`,
    python: `
class Solution:
    def longestComeback(self, results: List[int]) -> int:
        best = run = 0
        seen_fail = False
        for r in results:
            if r == 0:
                seen_fail = True
                run = 0
            elif seen_fail:
                run += 1
                best = max(best, run)
        return best
`,
    javascript: `
/**
 * @param {number[]} results
 * @return {number}
 */
var longestComeback = function (results) {
  let best = 0;
  let run = 0;
  let seenFail = false;
  for (const r of results) {
    if (r === 0) {
      seenFail = true;
      run = 0;
    } else if (seenFail) {
      run += 1;
      best = Math.max(best, run);
    }
  }
  return best;
};
`,
  },
  reference(results) {
    let best = 0;
    let run = 0;
    let seenFail = false;
    for (const r of results) {
      if (r === 0) {
        seenFail = true;
        run = 0;
      } else if (seenFail) {
        run += 1;
        best = Math.max(best, run);
      }
    }
    return best;
  },
  tests(kit) {
    const biased = (n, p) => Array.from({ length: n }, () => (kit.rng() < p ? 1 : 0));
    return [
      { label: 'Single failure', args: [[0]] },
      { label: 'Single pass', args: [[1]] },
      { label: 'Fail then pass', args: [[0, 1]] },
      { label: 'Longest run is at the start (trap)', args: [[1, 1, 1, 1, 1, 0, 1, 1, 0, 1]] },
      { label: 'Only failures', args: [Array(500).fill(0)] },
      { label: 'Alternating results', args: [Array.from({ length: 999 }, (_, i) => i % 2)] },
      { label: 'Comeback at the very end', args: [[...Array(300).fill(0), ...Array(700).fill(1)]] },
      { label: 'Random mostly passes', args: [biased(20000, 0.93)] },
      { label: 'Random mostly failures', args: [biased(20000, 0.2)] },
      { label: 'Large all passes', args: [Array(20000).fill(1)] },
    ];
  },
};
