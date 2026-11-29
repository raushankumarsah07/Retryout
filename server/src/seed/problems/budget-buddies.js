export default {
  title: 'Budget Buddies',
  slug: 'budget-buddies',
  difficulty: 'Easy',
  topics: ['Arrays'],
  companyTags: ['Amazon', 'Infosys', 'Wipro'],
  order: 2,
  description: `
After a four-hour mock-interview marathon, Aarav and Meera walk into the campus canteen with exactly \`budget\` rupees pooled between them. The snacks are lined up on the counter from left to right, and \`prices[i]\` is the price of the snack at position \`i\`.

They want to buy **two different snacks**, at positions \`i\` and \`j\` with \`i < j\`, whose prices add up to **exactly** \`budget\`, so that nothing is left over. Two snacks may have the same price, but a single snack cannot be bought twice.

Meera walks along the counter from left to right and stops at the first snack that completes such a pair with a snack she has already passed. In other words, among all valid pairs choose the one with the **smallest \`j\`**, and if several pairs share that \`j\`, the one with the **smallest \`i\`**.

Return \`[i, j]\` (0-based indices) for the chosen pair, or \`[-1, -1]\` if no two different snacks add up to \`budget\`.
`,
  constraints: `
- \`1 <= prices.length <= 10^5\`
- \`1 <= prices[i] <= 10^9\`
- \`2 <= budget <= 2 * 10^9\`
`,
  signature: {
    functionName: 'findBuddies',
    params: [
      { name: 'prices', type: 'int[]' },
      { name: 'budget', type: 'int' },
    ],
    returnType: 'int[]',
  },
  examples: [
    {
      args: [[20, 50, 15, 35, 30], 50],
      output: [2, 3],
      explanation:
        'Walking left to right, the snack at index 3 (35) is the first one that completes a pair, together with index 2 (15). The pair [0, 4] (20 + 30) also works, but its j is larger.',
    },
    {
      args: [[30, 30, 70, 30], 100],
      output: [0, 2],
      explanation: 'The snack at index 2 (70) completes the first pair. Indices 0 and 1 both cost 30, so the smaller index 0 is chosen.',
    },
    {
      args: [[50, 20, 45], 100],
      output: [-1, -1],
      explanation: 'Only one snack costs 50 and it cannot be bought twice, and no other two prices add up to 100.',
    },
  ],
  hints: [
    'Fix the right snack `j` first. Which price would its partner need to have?',
    'Scan from left to right and keep a hash map from each price to the index where you first saw it. The first `j` whose partner price is already in the map gives the answer.',
    'Look up `budget - prices[j]` before storing `prices[j]`, so a snack never pairs with itself, and never overwrite a price that is already stored: the earliest index must win.',
  ],
  solution: `
### Approach: one pass with a map of first positions

The pair with the smallest \`j\` is simply the first moment, while scanning from left to right, at which the current snack can be matched with one seen before. For that \`j\`, the best partner is the **earliest** index holding the price \`budget - prices[j]\`.

1. Keep a hash map \`firstSeen\` from a price to the first index where it appeared.
2. For each \`j\` from left to right, compute \`need = budget - prices[j]\`. If \`need\` is in the map, return \`[firstSeen[need], j]\` immediately.
3. Otherwise store \`prices[j]\`, but **only if it is not in the map yet**.
4. If the loop finishes, return \`[-1, -1]\`.

Looking up before inserting guarantees \`i < j\`, so a snack is never paired with itself.

**Complexity:** \`O(n)\` expected time and \`O(n)\` extra space.

**Retry tip:** the common mistake is overwriting the stored index when a price repeats, which returns a later \`i\`. Test \`prices = [3, 3, 7], budget = 10\`: the answer is \`[0, 2]\`, not \`[1, 2]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<int> findBuddies(vector<int>& prices, int budget) {
        unordered_map<int, int> firstSeen;  // price -> earliest index
        firstSeen.reserve(prices.size() * 2);
        for (int j = 0; j < (int) prices.size(); j++) {
            auto it = firstSeen.find(budget - prices[j]);
            if (it != firstSeen.end()) return {it->second, j};
            firstSeen.emplace(prices[j], j);  // does nothing if the price is already stored
        }
        return {-1, -1};
    }
};
`,
    java: `
class Solution {
    public int[] findBuddies(int[] prices, int budget) {
        Map<Integer, Integer> firstSeen = new HashMap<>();  // price -> earliest index
        for (int j = 0; j < prices.length; j++) {
            Integer i = firstSeen.get(budget - prices[j]);
            if (i != null) return new int[] {i, j};
            firstSeen.putIfAbsent(prices[j], j);  // keep the earliest index
        }
        return new int[] {-1, -1};
    }
}
`,
    python: `
class Solution:
    def findBuddies(self, prices: List[int], budget: int) -> List[int]:
        first_seen = {}  # price -> earliest index
        for j, price in enumerate(prices):
            i = first_seen.get(budget - price)
            if i is not None:
                return [i, j]
            first_seen.setdefault(price, j)  # keep the earliest index
        return [-1, -1]
`,
    javascript: `
/**
 * @param {number[]} prices
 * @param {number} budget
 * @return {number[]}
 */
var findBuddies = function (prices, budget) {
  const firstSeen = new Map(); // price -> earliest index
  for (let j = 0; j < prices.length; j++) {
    const i = firstSeen.get(budget - prices[j]);
    if (i !== undefined) return [i, j];
    if (!firstSeen.has(prices[j])) firstSeen.set(prices[j], j);
  }
  return [-1, -1];
};
`,
  },
  reference(prices, budget) {
    const firstSeen = new Map();
    for (let j = 0; j < prices.length; j += 1) {
      const i = firstSeen.get(budget - prices[j]);
      if (i !== undefined) return [i, j];
      if (!firstSeen.has(prices[j])) firstSeen.set(prices[j], j);
    }
    return [-1, -1];
  },
  tests(kit) {
    // Prices where no two different snacks add up to budget: from every
    // complementary pair {v, budget - v} only one side is ever used.
    const pairFree = (n, budget) => {
      const allowed = [];
      for (let v = 1; 2 * v < budget; v += 1) allowed.push(kit.bool() ? v : budget - v);
      return Array.from({ length: n }, () => kit.pick(allowed));
    };
    const lastCompletes = pairFree(19999, 1000);
    lastCompletes.push(1000 - kit.pick(lastCompletes.slice(15000)));
    const bigPrices = kit.distinct(1000, 1, 1000000000);
    const bigBudget = bigPrices[kit.int(500, 799)] + bigPrices[kit.int(800, 999)];
    return [
      { label: 'Only one snack', args: [[500], 1000] },
      { label: 'Two snacks that fit exactly', args: [[1, 9], 10] },
      { label: 'A snack cannot pair with itself', args: [[5, 1, 2], 10] },
      { label: 'Two snacks with the same price', args: [[7, 5, 1, 5], 10] },
      { label: 'Trap: repeated price keeps the earliest index', args: [[3, 3, 3, 7, 7], 10] },
      { label: 'Trap: smallest j beats smallest i', args: [[1, 50, 60, 40, 99], 100] },
      { label: 'Prices close to 10^9', args: [[1000000000, 999999999, 1, 1000000000], 2000000000] },
      { label: 'Random cheap snacks, many pairs', args: [kit.array(1000, 1, 100), kit.int(60, 140)] },
      { label: 'Random distinct large prices', args: [bigPrices, bigBudget] },
      { label: 'Large: pair completes at the last snack', args: [lastCompletes, 1000] },
      { label: 'Large: no two snacks fit', args: [pairFree(10000, 1000), 1000] },
    ];
  },
};
