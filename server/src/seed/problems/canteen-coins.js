export default {
  title: 'Canteen Coins',
  slug: 'canteen-coins',
  difficulty: 'Medium',
  topics: ['DP'],
  companyTags: ['Amazon', 'Flipkart', 'Infosys'],
  order: 17,
  description: `
The campus canteen runs on its own currency. The student council has minted canteen coins in a few unusual denominations, listed in \`coins\`, and every student can use as many coins of each denomination as they like.

After a long interview day, Neha wants a meal that costs exactly \`amount\` credits. The cashier only accepts exact payment and hates counting, so Neha wants to hand over as few coins as possible.

Return the **minimum number of coins** whose values add up to exactly \`amount\`. If no combination of coins adds up to \`amount\`, return \`-1\`. If \`amount\` is \`0\`, nothing has to be paid and the answer is \`0\`.
`,
  constraints: `
- \`1 <= coins.length <= 12\`
- \`1 <= coins[i] <= 10^4\`
- All values in \`coins\` are distinct
- \`0 <= amount <= 10^4\`
`,
  signature: {
    functionName: 'fewestCoins',
    params: [
      { name: 'coins', type: 'int[]' },
      { name: 'amount', type: 'int' },
    ],
    returnType: 'int',
  },
  examples: [
    {
      args: [[1, 7, 10], 14],
      output: 2,
      explanation: 'Two 7-credit coins make 14. Grabbing the 10 first would force 10 + 1 + 1 + 1 + 1, which is 5 coins.',
    },
    {
      args: [[5, 2], 11],
      output: 4,
      explanation: '5 + 2 + 2 + 2 = 11 uses 4 coins. Starting with two 5s leaves 1 credit, which no coin can pay.',
    },
    {
      args: [[4, 6], 9],
      output: -1,
      explanation: 'Any mix of 4s and 6s adds up to an even number, so 9 can never be paid exactly.',
    },
  ],
  hints: [
    'Always taking the biggest coin that fits is tempting but wrong: try `coins = [1, 7, 10]` with `amount = 14`. Think about the last coin handed over instead.',
    'If the last coin is worth `c`, the coins before it must pay exactly `amount - c` with as few coins as possible. So let `best[x]` be the fewest coins that pay exactly `x`, and compute it for every `x` from `0` up to `amount`.',
    '`best[0] = 0` and `best[x] = 1 + min(best[x - c])` over all coins `c <= x`. Use a large sentinel for amounts that cannot be paid (make sure adding 1 to it cannot overflow), and turn it into `-1` at the end.',
  ],
  solution: `
### Approach: DP over every amount from 0 to \`amount\`

Look at the last coin of an optimal payment. If it is worth \`c\`, the other coins pay exactly \`amount - c\`, and they must do it with as few coins as possible. So the best answer for \`amount\` is built from best answers for smaller amounts.

1. Let \`best[x]\` be the fewest coins that pay exactly \`x\`. Set \`best[0] = 0\` and every other entry to a sentinel \`INF\` that means "cannot be paid (yet)".
2. For every coin \`c\` and every \`x\` from \`c\` up to \`amount\` (in increasing order), set \`best[x] = min(best[x], best[x - c] + 1)\`. Going upward means \`best[x - c]\` may already use coin \`c\`, which is exactly what "unlimited coins" allows.
3. Return \`best[amount]\`, or \`-1\` if it is still \`INF\`.

Choosing \`INF = amount + 1\` works nicely: a real payment never needs more than \`amount\` coins, and \`INF + 1\` cannot overflow.

**Complexity:** \`O(amount * coins.length)\` time and \`O(amount)\` space.

**Retry tip:** greedy "largest coin first" is the classic wrong answer. With \`coins = [1, 7, 10]\` and \`amount = 14\` it pays 10 + 1 + 1 + 1 + 1 (5 coins) while 7 + 7 needs only 2, and with \`coins = [5, 2]\` and \`amount = 11\` it gets stuck and reports \`-1\` even though 5 + 2 + 2 + 2 works.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int fewestCoins(vector<int>& coins, int amount) {
        const int INF = amount + 1;  // more coins than any real payment needs
        vector<int> best(amount + 1, INF);
        best[0] = 0;
        for (int c : coins) {
            // increasing x lets coin c be reused any number of times
            for (int x = c; x <= amount; x++) {
                best[x] = min(best[x], best[x - c] + 1);
            }
        }
        return best[amount] == INF ? -1 : best[amount];
    }
};
`,
    java: `
class Solution {
    public int fewestCoins(int[] coins, int amount) {
        final int INF = amount + 1;  // more coins than any real payment needs
        int[] best = new int[amount + 1];
        Arrays.fill(best, INF);
        best[0] = 0;
        for (int c : coins) {
            // increasing x lets coin c be reused any number of times
            for (int x = c; x <= amount; x++) {
                best[x] = Math.min(best[x], best[x - c] + 1);
            }
        }
        return best[amount] == INF ? -1 : best[amount];
    }
}
`,
    python: `
class Solution:
    def fewestCoins(self, coins: List[int], amount: int) -> int:
        INF = amount + 1  # more coins than any real payment needs
        best = [0] + [INF] * amount
        for c in coins:
            # increasing x lets coin c be reused any number of times
            for x in range(c, amount + 1):
                if best[x - c] + 1 < best[x]:
                    best[x] = best[x - c] + 1
        return -1 if best[amount] == INF else best[amount]
`,
    javascript: `
/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
var fewestCoins = function (coins, amount) {
  const INF = amount + 1; // more coins than any real payment needs
  const best = new Array(amount + 1).fill(INF);
  best[0] = 0;
  for (const c of coins) {
    // increasing x lets coin c be reused any number of times
    for (let x = c; x <= amount; x += 1) {
      if (best[x - c] + 1 < best[x]) best[x] = best[x - c] + 1;
    }
  }
  return best[amount] === INF ? -1 : best[amount];
};
`,
  },
  reference(coins, amount) {
    const INF = amount + 1;
    const best = new Array(amount + 1).fill(INF);
    best[0] = 0;
    for (let x = 1; x <= amount; x += 1) {
      for (const c of coins) {
        if (c <= x && best[x - c] + 1 < best[x]) best[x] = best[x - c] + 1;
      }
    }
    return best[amount] === INF ? -1 : best[amount];
  },
  tests(kit) {
    return [
      { label: 'Nothing to pay', args: [[3, 8], 0] },
      { label: 'One coin is enough', args: [kit.shuffle([4, 9, 25]), 25] },
      { label: 'Every coin is too big', args: [[50, 80], 30] },
      { label: 'Single denomination, exact multiple', args: [[25], 10000] },
      { label: 'Single denomination, not a multiple', args: [[7], 9999] },
      { label: 'Trap: greedy uses too many coins', args: [kit.shuffle([4, 25, 40]), 9900] },
      { label: 'Trap: greedy gets stuck', args: [[10, 9], 9997] },
      { label: 'Impossible: only even coins', args: [kit.shuffle([6, 10, 14]), 9999] },
      { label: 'Two coprime coins', args: [[5, 7], 9998] },
      { label: 'A 1-credit coin is available', args: [kit.shuffle([1, 12, 19, 31]), 1999] },
      { label: 'Large random denominations', args: [kit.distinct(12, 5, 400), 10000] },
      { label: 'Large, big coins only', args: [kit.distinct(8, 700, 3000), 9973] },
    ];
  },
};
