// Kahn's algorithm with a min-heap of available topics. Shared by the reference.
function smallestFirstOrder(n, prerequisites) {
  const unlocks = Array.from({ length: n }, () => []);
  const waiting = new Array(n).fill(0);
  for (const [a, b] of prerequisites) {
    unlocks[b].push(a);
    waiting[a] += 1;
  }
  const heap = [];
  const push = (x) => {
    let i = heap.length;
    heap.push(x);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= x) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = x;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1] < heap[child]) child += 1;
        if (heap[child] >= last) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  for (let i = 0; i < n; i += 1) if (waiting[i] === 0) push(i);
  const order = [];
  while (heap.length > 0) {
    const t = pop();
    order.push(t);
    for (const next of unlocks[t]) {
      waiting[next] -= 1;
      if (waiting[next] === 0) push(next);
    }
  }
  return order.length === n ? order : [];
}

export default {
  title: 'Prerequisite Path',
  slug: 'prerequisite-path',
  difficulty: 'Medium',
  topics: ['Graphs'],
  companyTags: ['Amazon', 'Microsoft', 'Infosys'],
  order: 13,
  description: `
Your placement-prep planner lists \`n\` topics, numbered \`0\` to \`n - 1\`. Each entry \`[a, b]\` in \`prerequisites\` means that topic \`b\` must be studied **before** topic \`a\`.

You study one topic at a time, and you never study a topic twice. A topic is **available** when it has not been studied yet and all of its prerequisites have. You are a creature of habit: at every step you study the available topic with the **smallest number**.

Return the order in which you study all \`n\` topics. If you get stuck at some point (topics remain, but none of them is available, because some requirements go around in a circle), the plan is impossible: return an empty array \`[]\`.

The planner was filled in by several friends, so the same pair can appear more than once.
`,
  constraints: `
- \`1 <= n <= 10^4\`
- \`0 <= prerequisites.length <= 10^4\`
- \`prerequisites[i].length == 2\`
- \`0 <= prerequisites[i][0], prerequisites[i][1] < n\`
- \`prerequisites[i][0] != prerequisites[i][1]\`
- Pairs may repeat
`,
  signature: {
    functionName: 'studyOrder',
    params: [
      { name: 'n', type: 'int' },
      { name: 'prerequisites', type: 'int[][]' },
    ],
    returnType: 'int[]',
  },
  examples: [
    {
      args: [5, [[0, 3], [2, 3], [1, 0], [4, 2]]],
      output: [3, 0, 1, 2, 4],
      explanation:
        'Only topic 3 is available at first. It unlocks 0 and 2; you take 0, which unlocks 1. Now 1 and 2 are available, so 1 comes first, then 2, and finally 4.',
    },
    {
      args: [4, [[0, 1]]],
      output: [1, 0, 2, 3],
      explanation: 'Topics 1, 2 and 3 are available at the start. After 1, topic 0 becomes available and is the smallest.',
    },
    {
      args: [3, [[0, 1], [1, 2], [2, 0]]],
      output: [],
      explanation: 'Every topic waits for another one in a circle, so nothing can ever be studied.',
    },
  ],
  hints: [
    'Draw an edge `b -> a` for every pair `[a, b]`. A topic is available when all of its incoming edges come from studied topics, so count the unfinished prerequisites of every topic.',
    'This is a topological sort (Kahn\'s algorithm). A plain FIFO queue gives *a* valid order, but not necessarily the one asked for.',
    'Keep the available topics in a min-heap. Pop the smallest, append it, and decrease the counters of the topics it unlocks, pushing those that reach `0`. If fewer than `n` topics were popped, return `[]`.',
  ],
  solution: `
### Approach: Kahn's algorithm with a min-heap

1. For every pair \`[a, b]\`, add \`a\` to the list of topics unlocked by \`b\` and increase \`waiting[a]\`, the number of unfinished prerequisites of \`a\`. A repeated pair is simply counted twice, and it is also undone twice.
2. Push every topic with \`waiting[i] == 0\` into a min-heap.
3. While the heap is not empty, pop the smallest topic \`t\` and append it to the answer. For every topic \`x\` unlocked by \`t\`, decrease \`waiting[x]\`; when it reaches \`0\`, push \`x\`.
4. If the answer holds all \`n\` topics, return it. Otherwise some topics never became available because of a cycle: return \`[]\`.

The heap always holds exactly the available topics, so taking its minimum is exactly the "smallest available topic" rule.

**Complexity:** \`O((n + m) log n)\` time and \`O(n + m)\` space, where \`m = prerequisites.length\`.

**Retry tip:** the common mistake is using an ordinary queue. It produces a valid study order, but not the smallest-first one. For \`n = 3\`, \`prerequisites = [[0,1]]\` a queue gives \`[1,2,0]\`, while the answer is \`[1,0,2]\`: once topic 1 is done, topic 0 is available and is smaller than 2. Also remember to return \`[]\`, not the partial order, when a cycle blocks some topics.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<int> studyOrder(int n, vector<vector<int>>& prerequisites) {
        vector<vector<int>> unlocks(n);
        vector<int> waiting(n, 0);  // unfinished prerequisites of each topic
        for (auto& p : prerequisites) {
            unlocks[p[1]].push_back(p[0]);
            waiting[p[0]]++;
        }
        priority_queue<int, vector<int>, greater<int>> ready;  // available topics, smallest on top
        for (int i = 0; i < n; i++)
            if (waiting[i] == 0) ready.push(i);
        vector<int> order;
        while (!ready.empty()) {
            int t = ready.top();
            ready.pop();
            order.push_back(t);
            for (int next : unlocks[t])
                if (--waiting[next] == 0) ready.push(next);
        }
        if ((int)order.size() < n) return {};  // a cycle blocked some topics
        return order;
    }
};
`,
    java: `
class Solution {
    public int[] studyOrder(int n, int[][] prerequisites) {
        List<List<Integer>> unlocks = new ArrayList<>();
        for (int i = 0; i < n; i++) unlocks.add(new ArrayList<>());
        int[] waiting = new int[n]; // unfinished prerequisites of each topic
        for (int[] p : prerequisites) {
            unlocks.get(p[1]).add(p[0]);
            waiting[p[0]]++;
        }
        PriorityQueue<Integer> ready = new PriorityQueue<>(); // available topics, smallest first
        for (int i = 0; i < n; i++) if (waiting[i] == 0) ready.add(i);
        int[] order = new int[n];
        int count = 0;
        while (!ready.isEmpty()) {
            int t = ready.poll();
            order[count++] = t;
            for (int next : unlocks.get(t)) if (--waiting[next] == 0) ready.add(next);
        }
        return count == n ? order : new int[0]; // a cycle blocked some topics
    }
}
`,
    python: `
class Solution:
    def studyOrder(self, n: int, prerequisites: List[List[int]]) -> List[int]:
        unlocks = [[] for _ in range(n)]
        waiting = [0] * n  # unfinished prerequisites of each topic
        for a, b in prerequisites:
            unlocks[b].append(a)
            waiting[a] += 1
        # Available topics; a list built in increasing order is already a valid min-heap.
        ready = [i for i in range(n) if waiting[i] == 0]
        order = []
        while ready:
            t = heapq.heappop(ready)
            order.append(t)
            for nxt in unlocks[t]:
                waiting[nxt] -= 1
                if waiting[nxt] == 0:
                    heapq.heappush(ready, nxt)
        return order if len(order) == n else []  # a cycle blocked some topics
`,
    javascript: `
/**
 * @param {number} n
 * @param {number[][]} prerequisites
 * @return {number[]}
 */
var studyOrder = function (n, prerequisites) {
  const unlocks = Array.from({ length: n }, () => []);
  const waiting = new Array(n).fill(0); // unfinished prerequisites of each topic
  for (const [a, b] of prerequisites) {
    unlocks[b].push(a);
    waiting[a]++;
  }
  const heap = []; // binary min-heap of available topics
  const push = (x) => {
    let i = heap.length;
    heap.push(x);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= x) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = x;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
        if (heap[child] >= last) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  for (let i = 0; i < n; i++) if (waiting[i] === 0) push(i);
  const order = [];
  while (heap.length > 0) {
    const t = pop();
    order.push(t);
    for (const next of unlocks[t]) if (--waiting[next] === 0) push(next);
  }
  return order.length === n ? order : []; // a cycle blocked some topics
};
`,
  },
  reference(n, prerequisites) {
    return smallestFirstOrder(n, prerequisites);
  },
  tests(kit) {
    const range = (lo, hi) => Array.from({ length: hi - lo }, (_, i) => lo + i);
    // `count` random requirements that respect the hidden order `perm` (earlier topics come first).
    const dagPairs = (perm, count, reach) => {
      const pairs = [];
      while (pairs.length < count) {
        const i = kit.int(0, perm.length - 2);
        const j = Math.min(perm.length - 1, i + kit.int(1, reach));
        pairs.push([perm[j], perm[i]]);
      }
      return pairs;
    };

    const chainN = 1200;
    const reverseChain = [chainN, kit.shuffle(range(0, chainN - 1).map((i) => [i, i + 1]))];

    const fanN = 1500;
    const root = kit.int(fanN / 2, fanN - 1);
    const fanOut = [fanN, kit.shuffle(range(0, fanN).filter((i) => i !== root).map((i) => [i, root]))];

    // A random plan with one long circle of requirements hidden inside it.
    const hiddenCycle = (() => {
      const n = 4000;
      const perm = kit.shuffle(range(0, n));
      const pairs = dagPairs(perm, 1400, 40);
      const start = kit.int(0, n - 61);
      for (let k = start; k < start + 59; k += 1) pairs.push([perm[k + 1], perm[k]]);
      pairs.push([perm[start], perm[start + 59]]);
      return [n, kit.shuffle(pairs)];
    })();

    const bigN = 10000;
    const bigPlan = [bigN, dagPairs(kit.shuffle(range(0, bigN)), 5500, 300)];

    return [
      { label: 'Single topic', args: [1, []] },
      { label: 'No prerequisites at all', args: [7, []] },
      { label: 'Two topics need each other', args: [2, [[0, 1], [1, 0]]] },
      { label: 'Trap: a plain queue is not enough', args: [6, [[0, 5], [1, 4], [2, 3]]] },
      { label: 'Repeated requirements', args: [5, [[0, 4], [0, 4], [2, 0], [2, 0], [2, 4], [1, 3], [1, 3]]] },
      { label: 'Trap: progress, then a cycle', args: [8, [[1, 0], [2, 1], [3, 2], [5, 4], [6, 5], [4, 6], [7, 3]]] },
      { label: 'Long chain in reverse', args: reverseChain },
      { label: 'One topic unlocks everything', args: fanOut },
      { label: 'Hidden cycle in a big plan', args: hiddenCycle },
      { label: 'Large random plan', args: bigPlan },
    ];
  },
};
