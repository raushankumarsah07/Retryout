export default {
  title: 'Study Circles',
  slug: 'study-circles',
  difficulty: 'Medium',
  topics: ['Graphs'],
  companyTags: ['Google', 'Amazon', 'Accenture'],
  order: 11,
  description: `
Placement season is close, and the \`n\` students of a hostel wing, numbered \`0\` to \`n - 1\`, are forming study groups. Each entry \`[a, b]\` in \`pairs\` says that students \`a\` and \`b\` are friends.

Friends always prepare together, and so do friends of friends: if \`a\` studies with \`b\` and \`b\` studies with \`c\`, then \`a\`, \`b\` and \`c\` all belong to the same **study circle**. A student without any friends forms a circle on their own.

The friendship log was typed in by hand, so the same pair can appear several times (in either order), and an entry can even be a self-pair \`[a, a]\`. Such entries don't connect anyone new.

Return an array \`[circles, largest]\`, where \`circles\` is the number of study circles and \`largest\` is the number of students in the biggest circle.
`,
  constraints: `
- \`1 <= n <= 10^5\`
- \`0 <= pairs.length <= 10^5\`
- \`pairs[i].length == 2\`
- \`0 <= pairs[i][0], pairs[i][1] < n\`
- Pairs may repeat (in either order), and \`pairs[i][0] == pairs[i][1]\` is allowed
`,
  signature: {
    functionName: 'studyCircles',
    params: [
      { name: 'n', type: 'int' },
      { name: 'pairs', type: 'int[][]' },
    ],
    returnType: 'int[]',
  },
  examples: [
    {
      args: [6, [[0, 1], [2, 3], [1, 4]]],
      output: [3, 3],
      explanation: 'The circles are {0, 1, 4}, {2, 3} and {5}. The biggest one has 3 students.',
    },
    {
      args: [4, [[2, 2], [0, 3], [3, 0]]],
      output: [3, 2],
      explanation: 'The self-pair [2, 2] and the repeated pair [3, 0] add nothing new. The circles are {0, 3}, {1} and {2}.',
    },
    { args: [3, []], output: [3, 1], explanation: 'Nobody has a friend, so every student is a circle of size 1.' },
  ],
  hints: [
    'Treat students as nodes and pairs as undirected edges. A study circle is then a connected component.',
    'A Disjoint Set Union (union-find) lets you merge circles pair by pair. A BFS or DFS from every unvisited student works too.',
    'Only merge, decrease the circle count and add up sizes when the two students currently have different roots. Duplicates, self-pairs and cycles must change nothing.',
  ],
  solution: `
### Approach: union-find with circle sizes

1. Start with every student in a circle of their own: \`parent[i] = i\`, \`size[i] = 1\`, \`circles = n\`, \`largest = 1\`.
2. For every pair \`[a, b]\`, find the roots of \`a\` and \`b\`, compressing the paths you walk on.
3. If the roots are equal, the pair adds nothing (a duplicate, a self-pair or a cycle): skip it.
4. Otherwise attach the smaller circle's root under the larger one's, add the sizes, decrease \`circles\` and update \`largest\`.
5. Return \`[circles, largest]\`.

**Complexity:** \`O(n + m · α(n))\` time, practically linear, and \`O(n)\` extra space, where \`m = pairs.length\`.

**Retry tip:** the common mistake is assuming that every pair merges two circles, for example \`circles = n - pairs.length\`, or adding sizes without checking the roots first. Test \`n = 2\`, \`pairs = [[0,1],[1,0]]\`: the answer is \`[1,2]\`, not \`[0,2]\` or \`[1,4]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
    vector<int> parent, sz;

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];  // path halving
            x = parent[x];
        }
        return x;
    }

public:
    vector<int> studyCircles(int n, vector<vector<int>>& pairs) {
        parent.resize(n);
        iota(parent.begin(), parent.end(), 0);
        sz.assign(n, 1);
        int circles = n, largest = 1;
        for (auto& p : pairs) {
            int a = find(p[0]), b = find(p[1]);
            if (a == b) continue;  // already in the same circle
            if (sz[a] < sz[b]) swap(a, b);
            parent[b] = a;
            sz[a] += sz[b];
            largest = max(largest, sz[a]);
            circles--;
        }
        return {circles, largest};
    }
};
`,
    java: `
class Solution {
    private int[] parent;

    private int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]]; // path halving
            x = parent[x];
        }
        return x;
    }

    public int[] studyCircles(int n, int[][] pairs) {
        parent = new int[n];
        int[] size = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
        int circles = n, largest = 1;
        for (int[] p : pairs) {
            int a = find(p[0]), b = find(p[1]);
            if (a == b) continue; // already in the same circle
            if (size[a] < size[b]) {
                int t = a;
                a = b;
                b = t;
            }
            parent[b] = a;
            size[a] += size[b];
            largest = Math.max(largest, size[a]);
            circles--;
        }
        return new int[] {circles, largest};
    }
}
`,
    python: `
class Solution:
    def studyCircles(self, n: int, pairs: List[List[int]]) -> List[int]:
        parent = list(range(n))
        size = [1] * n

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]  # path halving
                x = parent[x]
            return x

        circles, largest = n, 1
        for a, b in pairs:
            ra, rb = find(a), find(b)
            if ra == rb:
                continue  # already in the same circle
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            largest = max(largest, size[ra])
            circles -= 1
        return [circles, largest]
`,
    javascript: `
/**
 * @param {number} n
 * @param {number[][]} pairs
 * @return {number[]}
 */
var studyCircles = function (n, pairs) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]; // path halving
      x = parent[x];
    }
    return x;
  };
  let circles = n;
  let largest = 1;
  for (const [a, b] of pairs) {
    let ra = find(a);
    let rb = find(b);
    if (ra === rb) continue; // already in the same circle
    if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
    parent[rb] = ra;
    size[ra] += size[rb];
    largest = Math.max(largest, size[ra]);
    circles--;
  }
  return [circles, largest];
};
`,
  },
  reference(n, pairs) {
    const parent = Array.from({ length: n }, (_, i) => i);
    const size = new Array(n).fill(1);
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    let circles = n;
    let largest = 1;
    for (const [a, b] of pairs) {
      let ra = find(a);
      let rb = find(b);
      if (ra === rb) continue;
      if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
      parent[rb] = ra;
      size[ra] += size[rb];
      largest = Math.max(largest, size[ra]);
      circles -= 1;
    }
    return [circles, largest];
  },
  tests(kit) {
    const orient = ([a, b]) => (kit.bool() ? [a, b] : [b, a]);
    // Edges of a path that visits the given students in order.
    const pathEdges = (ids) => ids.slice(1).map((v, i) => orient([ids[i], v]));
    const range = (lo, hi) => Array.from({ length: hi - lo }, (_, i) => lo + i);

    // Two big circles built in random order, joined by one last pair between random members.
    const twoHalves = (() => {
      const ids = kit.shuffle(range(0, 1600));
      const left = ids.slice(0, 800);
      const right = ids.slice(800);
      const pairs = kit.shuffle([...pathEdges(left), ...pathEdges(right)]);
      pairs.push([kit.pick(left), kit.pick(right)]);
      return [1600, pairs];
    })();

    // Groups of random sizes, each a shuffled path plus a few extra pairs that close cycles.
    const clusters = (() => {
      const n = 2000;
      const ids = kit.shuffle(range(0, n));
      const pairs = [];
      for (let start = 0; start < n; ) {
        const group = ids.slice(start, start + kit.int(1, 90));
        start += group.length;
        pairs.push(...pathEdges(group));
        for (let k = Math.floor(group.length / 6); k > 0; k -= 1) pairs.push([kit.pick(group), kit.pick(group)]);
      }
      return [n, kit.shuffle(pairs)];
    })();

    // Few distinct friendships, logged over and over, plus self-pairs.
    const noisyLog = (() => {
      const n = 300;
      const base = Array.from({ length: 140 }, () => [kit.int(0, n - 1), kit.int(0, n - 1)]);
      const pairs = Array.from({ length: 1100 }, () => orient(kit.pick(base)));
      for (let k = 0; k < 100; k += 1) {
        const s = kit.int(0, n - 1);
        pairs.push([s, s]);
      }
      return [n, kit.shuffle(pairs)];
    })();

    const hub = kit.int(0, 1499);
    const star = [1500, kit.shuffle(range(0, 1500).filter((v) => v !== hub).map((v) => orient([hub, v])))];
    const sparse = [100000, Array.from({ length: 3000 }, () => [kit.int(0, 99999), kit.int(0, 99999)])];

    return [
      { label: 'One student, no pairs', args: [1, []] },
      { label: 'Only self-pairs', args: [4, [[0, 0], [2, 2], [2, 2], [3, 3]]] },
      { label: 'Same pair logged three times (trap)', args: [2, [[0, 1], [1, 0], [0, 1]]] },
      { label: 'Friendship triangle (trap)', args: [5, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 3]]] },
      { label: 'Two big circles merge at the end', args: twoHalves },
      { label: 'Everyone around one student', args: star },
      { label: 'Clusters with cycles', args: clusters },
      { label: 'Noisy log with many duplicates', args: noisyLog },
      { label: 'Large wing, nobody paired', args: [100000, []] },
      { label: 'Large wing, few friendships', args: sparse },
    ];
  },
};
