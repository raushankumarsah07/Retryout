// Dijkstra over (cell, unlock used) states. Shared by the reference so tests and examples agree.
function fastestEscape(grid) {
  const m = grid.length;
  const n = grid[0].length;
  const cells = m * n;
  const SHIFT = 2 * cells; // a state is used * cells + cell, always below SHIFT
  const dist = new Array(2 * cells).fill(Infinity);
  dist[0] = 0;
  const heap = [0]; // binary min-heap of keys time * SHIFT + state
  const push = (key) => {
    let i = heap.length;
    heap.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= key) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = key;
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
  const dr = [1, -1, 0, 0];
  const dc = [0, 0, 1, -1];
  while (heap.length > 0) {
    const key = pop();
    const d = Math.floor(key / SHIFT);
    const state = key - d * SHIFT;
    if (d > dist[state]) continue;
    const used = state >= cells ? 1 : 0;
    const cell = state - used * cells;
    if (cell === cells - 1) return d;
    const r = Math.floor(cell / n);
    const c = cell % n;
    for (let k = 0; k < 4; k += 1) {
      const nr = r + dr[k];
      const nc = c + dc[k];
      if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
      const t = grid[nr][nc];
      let nu = used;
      let cost;
      if (t === 1) {
        if (used) continue;
        nu = 1;
        cost = 5;
      } else {
        cost = t === 2 ? 3 : 1;
      }
      const next = nu * cells + nr * n + nc;
      if (d + cost < dist[next]) {
        dist[next] = d + cost;
        push((d + cost) * SHIFT + next);
      }
    }
  }
  return -1;
}

export default {
  title: 'Campus Escape',
  slug: 'campus-escape',
  difficulty: 'Hard',
  topics: ['Graphs'],
  companyTags: ['Google', 'Microsoft', 'Flipkart'],
  order: 12,
  description: `
Your final interview starts in a few minutes, and the interview hall is at the opposite corner of the campus. The campus map is a grid \`grid\` with \`m\` rows and \`n\` columns. You stand in the top-left cell \`(0, 0)\`, and the hall is the bottom-right cell \`(m - 1, n - 1)\`.

In one move you step to one of the four neighbouring cells (up, down, left or right) without leaving the grid. A move costs the time needed to **enter** the cell you step into:

- \`0\` is an empty corridor: entering it takes \`1\` minute.
- \`2\` is a crowded corridor: entering it takes \`3\` minutes.
- \`1\` is a locked room that normally blocks the way.

Luckily, the night guard owes you a favour: during the whole trip he will unlock **at most one** locked room for you. Entering that room takes \`5\` minutes, because he is slow with his keys. Every other locked room stays blocked.

You are already standing in the start cell, so its own time is never counted. Return the minimum number of minutes needed to reach the hall, or \`-1\` if the hall cannot be reached even with the guard's help. If the start cell is the hall, the answer is \`0\`.
`,
  constraints: `
- \`m == grid.length\`, \`n == grid[i].length\`
- \`1 <= m, n <= 150\`
- \`grid[i][j]\` is \`0\`, \`1\` or \`2\`
- \`grid[0][0] != 1\` and \`grid[m - 1][n - 1] != 1\`
`,
  signature: {
    functionName: 'escapeTime',
    params: [{ name: 'grid', type: 'int[][]' }],
    returnType: 'int',
  },
  examples: [
    {
      args: [[[0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 1, 1, 1], [0, 0, 0, 0]]],
      output: 11,
      explanation:
        'Walking around the locked rooms takes 13 minutes. Unlocking the room at (1, 0) costs 5 minutes, and the remaining 6 corridor cells take 1 minute each: 11 minutes.',
    },
    {
      args: [[[0, 1, 0], [2, 1, 0], [0, 0, 0]]],
      output: 6,
      explanation:
        'Going down through the crowded corridor takes 3 + 1 + 1 + 1 = 6 minutes. Unlocking (0, 1) instead would take 5 + 1 + 1 + 1 = 8 minutes.',
    },
    {
      args: [[[0, 1, 1], [1, 1, 1], [1, 1, 0]]],
      output: -1,
      explanation: 'Every route to the hall passes through at least two locked rooms, but only one can be unlocked.',
    },
  ],
  hints: [
    'Without the guard, this is a shortest path with positive weights: run Dijkstra on the grid, where moving into a cell costs that cell\'s time.',
    'Whether the unlock is still available changes what you can do later, so a cell alone is not a good enough state. Use `(row, col, used)` and keep two distance tables.',
    'From `(r, c, used)`, stepping into a corridor keeps `used`. Stepping into a locked room is only allowed when `used == 0`; it costs `5` and leads to `used == 1`. The answer is the first time the hall is popped from the heap.',
  ],
  solution: `
### Approach: Dijkstra on (cell, unlock used) states

1. A state is \`(r, c, used)\`, where \`used\` tells whether the guard's single unlock has been spent. Keep \`dist[used][cell]\`, all infinite except \`dist[0][start] = 0\`.
2. Push \`(0, used = 0, start)\` into a min-heap ordered by time.
3. Pop the state with the smallest time and skip it if it is stale (its time is larger than the stored distance). If it is the hall, return its time: Dijkstra pops every state with its final distance, so the first hall state popped is the best over both values of \`used\`.
4. For each of the 4 neighbours inside the grid: a corridor costs \`1\` or \`3\` and keeps \`used\`. A locked room is only allowed when \`used == 0\`; it costs \`5\` and sets \`used = 1\`. Push the neighbour state whenever its distance improves.
5. If the heap runs empty, the hall is unreachable: return \`-1\`.

**Complexity:** \`O(m · n · log(m · n))\` time and \`O(m · n)\` space: there are \`2 · m · n\` states with at most 4 moves each.

**Retry tip:** the common mistake is keeping a single distance per cell. The fastest way into a cell may have already spent the unlock, while a slower way that saved it is the only one that gets through a later locked room. In \`[[0,1,0,0,1,0],[2,2,2,0,1,0]]\` the answer is \`16\` (walk the crowded row and unlock a room in column \`4\`), but per-cell distances return \`-1\`: the quick unlock at \`(0, 1)\` claims every cell before column \`4\` first.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int escapeTime(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        // dist[used][cell]: best time to stand on cell with the unlock spent (1) or not (0)
        vector<vector<int>> dist(2, vector<int>(m * n, INT_MAX));
        priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> pq;  // {time, used, cell}
        dist[0][0] = 0;
        pq.push({0, 0, 0});
        const int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
        while (!pq.empty()) {
            auto [d, used, cell] = pq.top();
            pq.pop();
            if (d > dist[used][cell]) continue;  // stale entry
            if (cell == m * n - 1) return d;
            int r = cell / n, c = cell % n;
            for (int k = 0; k < 4; k++) {
                int nr = r + dr[k], nc = c + dc[k];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
                int t = grid[nr][nc], nu = used, cost;
                if (t == 1) {
                    if (used) continue;  // the unlock is already spent
                    nu = 1;
                    cost = 5;
                } else {
                    cost = t == 2 ? 3 : 1;
                }
                int nd = d + cost, nx = nr * n + nc;
                if (nd < dist[nu][nx]) {
                    dist[nu][nx] = nd;
                    pq.push({nd, nu, nx});
                }
            }
        }
        return -1;
    }
};
`,
    java: `
class Solution {
    public int escapeTime(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        // dist[used][cell]: best time to stand on cell with the unlock spent (1) or not (0)
        int[][] dist = new int[2][m * n];
        for (int[] row : dist) Arrays.fill(row, Integer.MAX_VALUE);
        dist[0][0] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.add(new int[] {0, 0, 0}); // {time, used, cell}
        int[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};
        while (!pq.isEmpty()) {
            int[] top = pq.poll();
            int d = top[0], used = top[1], cell = top[2];
            if (d > dist[used][cell]) continue; // stale entry
            if (cell == m * n - 1) return d;
            int r = cell / n, c = cell % n;
            for (int k = 0; k < 4; k++) {
                int nr = r + dr[k], nc = c + dc[k];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
                int t = grid[nr][nc], nu = used, cost;
                if (t == 1) {
                    if (used == 1) continue; // the unlock is already spent
                    nu = 1;
                    cost = 5;
                } else {
                    cost = t == 2 ? 3 : 1;
                }
                int nd = d + cost, nx = nr * n + nc;
                if (nd < dist[nu][nx]) {
                    dist[nu][nx] = nd;
                    pq.add(new int[] {nd, nu, nx});
                }
            }
        }
        return -1;
    }
}
`,
    python: `
class Solution:
    def escapeTime(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])
        target = m * n - 1
        INF = float("inf")
        # dist[used][cell]: best time to stand on cell with the unlock spent (1) or not (0)
        dist = [[INF] * (m * n) for _ in range(2)]
        dist[0][0] = 0
        heap = [(0, 0, 0)]  # (time, used, cell)
        while heap:
            d, used, cell = heapq.heappop(heap)
            if d > dist[used][cell]:
                continue  # stale entry
            if cell == target:
                return d
            r, c = divmod(cell, n)
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n:
                    t = grid[nr][nc]
                    if t == 1:
                        if used:
                            continue  # the unlock is already spent
                        nu, cost = 1, 5
                    else:
                        nu, cost = used, (3 if t == 2 else 1)
                    nd, nx = d + cost, nr * n + nc
                    if nd < dist[nu][nx]:
                        dist[nu][nx] = nd
                        heapq.heappush(heap, (nd, nu, nx))
        return -1
`,
    javascript: `
/**
 * @param {number[][]} grid
 * @return {number}
 */
var escapeTime = function (grid) {
  const m = grid.length;
  const n = grid[0].length;
  const cells = m * n;
  const SHIFT = 2 * cells; // a state is used * cells + cell, always below SHIFT
  const dist = new Array(2 * cells).fill(Infinity);
  dist[0] = 0;
  const heap = [0]; // binary min-heap of keys time * SHIFT + state
  const push = (key) => {
    let i = heap.length;
    heap.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= key) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = key;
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
  const dr = [1, -1, 0, 0];
  const dc = [0, 0, 1, -1];
  while (heap.length > 0) {
    const key = pop();
    const d = Math.floor(key / SHIFT);
    const state = key - d * SHIFT;
    if (d > dist[state]) continue; // stale entry
    const used = state >= cells ? 1 : 0;
    const cell = state - used * cells;
    if (cell === cells - 1) return d;
    const r = Math.floor(cell / n);
    const c = cell % n;
    for (let k = 0; k < 4; k++) {
      const nr = r + dr[k];
      const nc = c + dc[k];
      if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
      const t = grid[nr][nc];
      let nu = used;
      let cost;
      if (t === 1) {
        if (used) continue; // the unlock is already spent
        nu = 1;
        cost = 5;
      } else {
        cost = t === 2 ? 3 : 1;
      }
      const next = nu * cells + nr * n + nc;
      if (d + cost < dist[next]) {
        dist[next] = d + cost;
        push((d + cost) * SHIFT + next);
      }
    }
  }
  return -1;
};
`,
  },
  reference(grid) {
    return fastestEscape(grid);
  },
  tests(kit) {
    const randomCampus = (m, n, lockedP, crowdedP) => {
      const grid = Array.from({ length: m }, () =>
        Array.from({ length: n }, () => (kit.bool(lockedP) ? 1 : kit.bool(crowdedP) ? 2 : 0)),
      );
      grid[0][0] = 0;
      grid[m - 1][n - 1] = 0;
      return grid;
    };

    // Open rows separated by locked rows with a single gap at alternating ends: a very long snake.
    const serpentine = (() => {
      const m = 149;
      const n = 150;
      const grid = [];
      for (let r = 0; r < m; r += 1) {
        if (r % 2 === 0) {
          grid.push(Array.from({ length: n }, () => (kit.bool(0.15) ? 2 : 0)));
        } else {
          const row = new Array(n).fill(1);
          row[r % 4 === 1 ? n - 1 : 0] = 0;
          grid.push(row);
        }
      }
      grid[0][0] = 0;
      grid[m - 1][n - 1] = 0;
      return grid;
    })();

    // The hall sits behind two layers of locked rooms.
    const sealed = (() => {
      const grid = randomCampus(100, 100, 0.25, 0.2);
      for (let r = 97; r < 100; r += 1) for (let c = 97; c < 100; c += 1) grid[r][c] = 1;
      grid[99][99] = 0;
      return grid;
    })();

    return [
      { label: 'Single cell', args: [[[0]]] },
      { label: 'Crowded start is free', args: [[[2, 0, 2, 0, 2]]] },
      { label: 'One locked room in a single column', args: [[[0], [1], [0]]] },
      { label: 'Trap: unlock spent too early', args: [[[0, 1, 0, 0, 1, 0], [2, 2, 2, 0, 1, 0]]] },
      { label: 'Two unlocks would be needed', args: [[[0, 1, 0], [1, 1, 1], [0, 1, 0]]] },
      { label: 'One step back beats the unlock', args: [[[0, 0, 0], [1, 0, 1], [0, 0, 1], [0, 1, 1], [0, 0, 0]]] },
      { label: 'Snake where the unlock pays off', args: [[[0, 0, 0, 0, 0], [1, 1, 1, 1, 0], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 0, 0, 0]]] },
      { label: 'Medium campus, many locked rooms', args: [randomCampus(40, 40, 0.4, 0.2)] },
      { label: 'Large serpentine campus', args: [serpentine] },
      { label: 'Large random campus', args: [randomCampus(150, 150, 0.3, 0.2)] },
      { label: 'Large campus, hall sealed off', args: [sealed] },
    ];
  },
};
