export default {
  title: 'Peak Confidence Window',
  slug: 'peak-confidence-window',
  difficulty: 'Hard',
  topics: ['Stack/Queue', 'Arrays'],
  companyTags: ['Amazon', 'Google', 'Flipkart'],
  order: 8,
  description: `
Every evening of placement season, Tanvi rates her confidence with an integer score: positive after a good day, negative after a rough mock interview. Her mentor keeps telling her that a steady mind matters as much as a high score, so she wants to measure how much her confidence **swings** over short periods.

You are given the array \`scores\`, where \`scores[i]\` is her score on day \`i\`, and an integer \`k\`. The **swing** of a window of \`k\` consecutive days is the highest score in the window minus the lowest score in the window.

Let \`n\` be the length of \`scores\`. Return an array of \`n - k + 1\` integers whose element at index \`j\` is the swing of the window covering days \`j\` to \`j + k - 1\` (both included).
`,
  constraints: `
- \`1 <= k <= scores.length <= 10^5\`
- \`-10^4 <= scores[i] <= 10^4\`
`,
  signature: {
    functionName: 'confidenceSwings',
    params: [
      { name: 'scores', type: 'int[]' },
      { name: 'k', type: 'int' },
    ],
    returnType: 'int[]',
  },
  examples: [
    {
      args: [[4, -2, 7, 3, 3, 9], 3],
      output: [9, 9, 4, 6],
      explanation:
        'The windows are [4,-2,7], [-2,7,3], [7,3,3] and [3,3,9]. Their swings are 7 - (-2) = 9, 7 - (-2) = 9, 7 - 3 = 4 and 9 - 3 = 6.',
    },
    {
      args: [[-3, -8, -1, -6], 2],
      output: [5, 7, 5],
      explanation: 'All scores are negative. The window [-8,-1] has the largest swing, -1 - (-8) = 7.',
    },
    {
      args: [[10, -10, 3], 1],
      output: [0, 0, 0],
      explanation: 'Each window holds a single day, so its highest and lowest scores are equal.',
    },
  ],
  hints: [
    'Recomputing the maximum and minimum of every window from scratch costs `O(k)` per window. What could you carry over from one window to the next?',
    'Solve the maximum alone first. Keep a deque of indices whose scores decrease from front to back: when a new score arrives, any older score that is not larger can never be a window maximum again, so remove it from the back.',
    'Use a second deque the same way for the minimum. Before reading the fronts, drop a front index that has slid out of the window (index `<= i - k`). Store indices rather than scores, so you always know when an element leaves.',
  ],
  solution: `
### Approach: two monotonic deques of indices

1. Keep \`maxQ\`, a deque of indices whose scores strictly decrease from front to back, and \`minQ\`, a deque of indices whose scores strictly increase from front to back.
2. For each day \`i\`, pop from the back of \`maxQ\` while the score there is \`<= scores[i]\`, then push \`i\`. Those days are older and not larger, so they can never be the maximum of a later window. Do the same for \`minQ\` with \`>=\`.
3. Exactly one day leaves the window at each step. If the front index of a deque is \`<= i - k\`, pop it from the front.
4. Once \`i >= k - 1\`, the fronts hold the maximum and the minimum of the current window: append \`scores[maxQ.front] - scores[minQ.front]\` to the answer.

Every index is pushed into and popped from each deque at most once, so the total work is linear.

**Complexity:** \`O(n)\` time and \`O(k)\` extra space besides the output.

**Retry tip:** the common mistake is storing scores instead of indices and removing the leaving day by comparing values. When equal scores have been merged in the deque, the day that leaves also removes a newer, equal score that is still in the window. Test \`scores = [5, 5, 1], k = 2\`: the answer is \`[0, 4]\`, not \`[0, 0]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<int> confidenceSwings(vector<int>& scores, int k) {
        int n = scores.size();
        deque<int> maxQ, minQ;  // indices: scores fall along maxQ and rise along minQ
        vector<int> swings;
        swings.reserve(n - k + 1);
        for (int i = 0; i < n; i++) {
            while (!maxQ.empty() && scores[maxQ.back()] <= scores[i]) maxQ.pop_back();
            while (!minQ.empty() && scores[minQ.back()] >= scores[i]) minQ.pop_back();
            maxQ.push_back(i);
            minQ.push_back(i);
            if (maxQ.front() <= i - k) maxQ.pop_front();  // that day has left the window
            if (minQ.front() <= i - k) minQ.pop_front();
            if (i >= k - 1) swings.push_back(scores[maxQ.front()] - scores[minQ.front()]);
        }
        return swings;
    }
};
`,
    java: `
class Solution {
    public int[] confidenceSwings(int[] scores, int k) {
        int n = scores.length;
        Deque<Integer> maxQ = new ArrayDeque<>();  // indices: scores fall from front to back
        Deque<Integer> minQ = new ArrayDeque<>();  // indices: scores rise from front to back
        int[] swings = new int[n - k + 1];
        for (int i = 0; i < n; i++) {
            while (!maxQ.isEmpty() && scores[maxQ.peekLast()] <= scores[i]) maxQ.pollLast();
            while (!minQ.isEmpty() && scores[minQ.peekLast()] >= scores[i]) minQ.pollLast();
            maxQ.addLast(i);
            minQ.addLast(i);
            if (maxQ.peekFirst() <= i - k) maxQ.pollFirst();  // that day has left the window
            if (minQ.peekFirst() <= i - k) minQ.pollFirst();
            if (i >= k - 1) swings[i - k + 1] = scores[maxQ.peekFirst()] - scores[minQ.peekFirst()];
        }
        return swings;
    }
}
`,
    python: `
class Solution:
    def confidenceSwings(self, scores: List[int], k: int) -> List[int]:
        max_q, min_q = deque(), deque()  # indices: scores fall along max_q and rise along min_q
        swings = []
        for i, x in enumerate(scores):
            while max_q and scores[max_q[-1]] <= x:
                max_q.pop()
            while min_q and scores[min_q[-1]] >= x:
                min_q.pop()
            max_q.append(i)
            min_q.append(i)
            if max_q[0] <= i - k:  # that day has left the window
                max_q.popleft()
            if min_q[0] <= i - k:
                min_q.popleft()
            if i >= k - 1:
                swings.append(scores[max_q[0]] - scores[min_q[0]])
        return swings
`,
    javascript: `
/**
 * @param {number[]} scores
 * @param {number} k
 * @return {number[]}
 */
var confidenceSwings = function (scores, k) {
  const n = scores.length;
  // Each deque is an index array with head and tail pointers; at most n indices are ever stored.
  const maxQ = new Int32Array(n);
  const minQ = new Int32Array(n);
  let maxHead = 0, maxTail = 0, minHead = 0, minTail = 0;
  const swings = [];
  for (let i = 0; i < n; i++) {
    const x = scores[i];
    while (maxTail > maxHead && scores[maxQ[maxTail - 1]] <= x) maxTail--;
    while (minTail > minHead && scores[minQ[minTail - 1]] >= x) minTail--;
    maxQ[maxTail++] = i;
    minQ[minTail++] = i;
    if (maxQ[maxHead] <= i - k) maxHead++; // that day has left the window
    if (minQ[minHead] <= i - k) minHead++;
    if (i >= k - 1) swings.push(scores[maxQ[maxHead]] - scores[minQ[minHead]]);
  }
  return swings;
};
`,
  },
  reference(scores, k) {
    const maxQ = [];
    const minQ = [];
    let maxHead = 0;
    let minHead = 0;
    const swings = [];
    for (let i = 0; i < scores.length; i += 1) {
      const x = scores[i];
      while (maxQ.length > maxHead && scores[maxQ[maxQ.length - 1]] <= x) maxQ.pop();
      while (minQ.length > minHead && scores[minQ[minQ.length - 1]] >= x) minQ.pop();
      maxQ.push(i);
      minQ.push(i);
      if (maxQ[maxHead] <= i - k) maxHead += 1;
      if (minQ[minHead] <= i - k) minHead += 1;
      if (i >= k - 1) swings.push(scores[maxQ[maxHead]] - scores[minQ[minHead]]);
    }
    return swings;
  },
  tests(kit) {
    // A slow rise-and-fall trend (period 500) with day-to-day noise.
    const wavy = Array.from({ length: 12000 }, (_, i) => Math.abs((i % 500) - 250) - 125 + kit.int(-20, 20));
    // A random walk, so the extremes of a wide window keep changing.
    const walk = [];
    for (let i = 0, level = 0; i < 12000; i += 1) {
      level = Math.max(-10000, Math.min(10000, level + kit.int(-12, 12)));
      walk.push(level);
    }
    return [
      { label: 'Single day', args: [[7], 1] },
      { label: 'One window covers every day', args: [[3, -2, 7, 7, 0], 5] },
      { label: 'Windows of a single day', args: [kit.array(60, -10000, 10000), 1] },
      { label: 'All scores equal', args: [Array(300).fill(-4), 17] },
      { label: 'Strictly increasing scores', args: [Array.from({ length: 400 }, (_, i) => 3 * i - 600), 25] },
      { label: 'Strictly decreasing scores', args: [Array.from({ length: 400 }, (_, i) => 500 - 2 * i), 40] },
      { label: 'Trap: only negative scores', args: [[-5, -9, -3, -12, -7], 2] },
      { label: 'Trap: a repeated peak leaves the window', args: [[5, 5, 1, 1, 5, 5, 1], 2] },
      { label: 'Many repeated scores', args: [kit.array(2000, -2, 2), 7] },
      { label: 'Extreme scores', args: [[10000, -10000, 10000, -10000, 0], 2] },
      { label: 'Large: drifting scores, wide window', args: [walk, 6000] },
      { label: 'Large: wavy trend, narrow window', args: [wavy, 40] },
    ];
  },
};
