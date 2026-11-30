// Original demo community content (pure data, no database access): discussion threads,
// Retry Stories, problem discussions and shared solutions written for the seeded cast.
// Every shared solution is checked against the real tests by
//   npm run verify:problems -- --community

/**
 * Problems the demo cast solved and how many judged attempts each took (the last one was
 * Accepted). Retry Stories are "verified" against these, shared solutions require them, and
 * the demo activity simulation replays them as real submissions.
 */
export const SCRIPTED_SOLVES = [
  { user: 'demo', problem: 'longest-balanced-block', attempts: 6, daysAgo: 2 },
  { user: 'aarav', problem: 'prerequisite-path', attempts: 3, daysAgo: 6 },
  { user: 'ishaan', problem: 'canteen-coins', attempts: 5, daysAgo: 4 },
  { user: 'ananya', problem: 'peak-confidence-window', attempts: 4, daysAgo: 9 },
  { user: 'vikram', problem: 'bracket-garden', attempts: 4, daysAgo: 3 },
  { user: 'rohan', problem: 'budget-buddies', attempts: 3, daysAgo: 1 },
  { user: 'sneha', problem: 'compress-the-retry-log', attempts: 3, daysAgo: 12 },
  { user: 'meera', problem: 'campus-escape', attempts: 2, daysAgo: 15 },
  { user: 'diya', problem: 'budget-buddies', attempts: 1, daysAgo: 18 },
];

/** Shared solutions (kind "solution"). `code` is what the student wrote in the editor. */
export const COMMUNITY_SOLUTIONS = [
  {
    key: 'sol-campus-escape',
    author: 'meera',
    problem: 'campus-escape',
    language: 'cpp',
    daysAgo: 14,
    up: 7,
    title: 'Dijkstra over (cell, unlock used) states',
    content: `**Idea:** the guard's favour is a resource, so it belongs in the state. Every cell exists twice: once with the unlock still available and once with it spent.

- Entering \`0\` costs 1, entering \`2\` costs 3, and the unlock state stays the same.
- Entering \`1\` is only allowed while the unlock is available. It costs 5 and moves you to the "spent" layer.
- Run Dijkstra from \`(0, 0, unused)\` and return the first time the hall is popped from the heap, in either layer.

**Complexity:** \`O(m·n·log(m·n))\` time, \`O(m·n)\` memory (two layers).

My first attempt used one distance table and failed: a fast arrival with the unlock spent overwrote a slower arrival that still had it, and only the slower one could get through a later wall.`,
    code: `class Solution {
public:
    int escapeTime(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size(), cells = m * n;
        // best[k][cell]: fastest arrival at cell with k unlocks used (0 or 1)
        vector<vector<int>> best(2, vector<int>(cells, INT_MAX));
        // (time, k * cells + cell), smallest time on top
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
        best[0][0] = 0;
        pq.push({0, 0});
        const int dr[4] = {1, -1, 0, 0};
        const int dc[4] = {0, 0, 1, -1};
        while (!pq.empty()) {
            int t = pq.top().first, state = pq.top().second;
            pq.pop();
            int k = state / cells, cell = state % cells;
            if (t > best[k][cell]) continue;  // stale entry
            if (cell == cells - 1) return t;
            int r = cell / n, c = cell % n;
            for (int d = 0; d < 4; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nc < 0 || nr >= m || nc >= n) continue;
                int nk = k, cost;
                if (grid[nr][nc] == 1) {
                    if (k == 1) continue;  // the guard already helped once
                    nk = 1;
                    cost = 5;
                } else {
                    cost = grid[nr][nc] == 2 ? 3 : 1;
                }
                int next = nr * n + nc;
                if (t + cost < best[nk][next]) {
                    best[nk][next] = t + cost;
                    pq.push({t + cost, nk * cells + next});
                }
            }
        }
        return -1;
    }
};`,
    replies: [
      { author: 'aarav', after: 20, up: 3, content: 'The two-layer picture made this click for me. I had exactly the same single-table bug.' },
      {
        author: 'diya',
        after: 52,
        up: 1,
        content: 'Why return as soon as the hall is popped, and not after the whole heap is empty?',
        replies: [
          {
            author: 'meera',
            after: 3,
            up: 2,
            content: 'All costs are positive, so the first time a state leaves the heap its time is final. Nothing popped later can be faster.',
          },
        ],
      },
    ],
  },
  {
    key: 'sol-prerequisite-path',
    author: 'aarav',
    problem: 'prerequisite-path',
    language: 'python',
    daysAgo: 5,
    up: 5,
    title: "Kahn's algorithm with a min-heap",
    content: `Topological sort, but the problem wants the **smallest available topic** at every step, so the queue has to be a min-heap.

1. Count the unfinished prerequisites of every topic. Duplicate pairs are fine: each copy is counted once and removed once.
2. Push every topic whose count is \`0\` into a heap.
3. Pop the smallest, append it, and decrement the topics it unlocks. Push the ones that reach \`0\`.
4. If fewer than \`n\` topics were popped, a cycle blocked the rest: return \`[]\`.

**Complexity:** \`O((n + e) log n)\` time, \`O(n + e)\` memory.`,
    code: `class Solution:
    def studyOrder(self, n: int, prerequisites: List[List[int]]) -> List[int]:
        unlocks = [[] for _ in range(n)]
        pending = [0] * n
        for topic, before in prerequisites:
            unlocks[before].append(topic)
            pending[topic] += 1

        ready = [t for t in range(n) if pending[t] == 0]
        heapq.heapify(ready)
        order = []
        while ready:
            topic = heapq.heappop(ready)
            order.append(topic)
            for nxt in unlocks[topic]:
                pending[nxt] -= 1
                if pending[nxt] == 0:
                    heapq.heappush(ready, nxt)

        return order if len(order) == n else []`,
    replies: [{ author: 'ananya', after: 9, up: 1, content: 'Using `heapify` on the starting list is a neat touch.' }],
  },
  {
    key: 'sol-budget-buddies',
    author: 'diya',
    problem: 'budget-buddies',
    language: 'python',
    daysAgo: 17,
    up: 8,
    title: 'One pass with a first-seen hash map',
    content: `Fix the right snack \`j\` and ask: have I already passed a snack priced \`budget - prices[j]\`?

- Look up the partner **before** storing \`prices[j]\`, so a snack never pairs with itself.
- Store a price only the **first** time you see it, so the smallest \`i\` wins ties.
- The first \`j\` that finds a partner is the smallest possible \`j\`, so return right away.

**Complexity:** \`O(n)\` time, \`O(n)\` memory.`,
    code: `class Solution:
    def findBuddies(self, prices: List[int], budget: int) -> List[int]:
        seen = {}  # price -> first index where it appeared
        for j in range(len(prices)):
            need = budget - prices[j]
            if need in seen:
                return [seen[need], j]
            if prices[j] not in seen:
                seen[prices[j]] = j
        return [-1, -1]`,
    replies: [
      { author: 'rohan', after: 380, up: 2, content: 'Clean! "Look up before storing" is exactly the bug I had on attempt 2.' },
      { author: 'sneha', after: 30, up: 1, content: 'Short and readable. Bookmarked for revision.' },
    ],
  },
  {
    key: 'sol-peak-confidence-window',
    author: 'ananya',
    problem: 'peak-confidence-window',
    language: 'java',
    daysAgo: 8,
    up: 6,
    title: 'Two monotonic deques in O(n)',
    content: `Keep two deques of **indices**:

- \`high\`: scores decreasing from front to back, so the front is the window maximum
- \`low\`: scores increasing from front to back, so the front is the window minimum

For each new day \`i\`, pop from the back of \`high\` while those scores are \`<=\` the new one (they can never be the maximum again), and do the mirror for \`low\`. Then drop a front index that slid out of the window (\`<= i - k\`). Once \`i >= k - 1\`, the swing is \`scores[high.front] - scores[low.front]\`.

Every index enters and leaves each deque at most once: **\`O(n)\`** time, \`O(k)\` extra memory.`,
    code: `class Solution {
    public int[] confidenceSwings(int[] scores, int k) {
        int n = scores.length;
        int[] swings = new int[n - k + 1];
        Deque<Integer> high = new ArrayDeque<>();  // indices, scores decreasing
        Deque<Integer> low = new ArrayDeque<>();   // indices, scores increasing
        for (int i = 0; i < n; i++) {
            while (!high.isEmpty() && scores[high.peekLast()] <= scores[i]) high.pollLast();
            while (!low.isEmpty() && scores[low.peekLast()] >= scores[i]) low.pollLast();
            high.addLast(i);
            low.addLast(i);
            if (high.peekFirst() <= i - k) high.pollFirst();
            if (low.peekFirst() <= i - k) low.pollFirst();
            if (i >= k - 1) swings[i - k + 1] = scores[high.peekFirst()] - scores[low.peekFirst()];
        }
        return swings;
    }
}`,
    replies: [{ author: 'vikram', after: 26, up: 2, content: 'Finally a Java deque solution that I can read. Thanks for the comments on each deque.' }],
  },
  {
    key: 'sol-longest-balanced-block',
    author: 'demo',
    problem: 'longest-balanced-block',
    language: 'javascript',
    daysAgo: 2,
    up: 4,
    title: 'Stack of indices with a barrier at the bottom',
    content: `Push **indices**, not characters, and keep a *barrier* at the bottom of the stack: no balanced block can start at or before it. Start with the barrier \`-1\`.

- Opening bracket: push its index.
- Closing bracket that matches the opening bracket on top: pop it. The longest block ending here starts right after the new top, so its length is \`i - top\`.
- Anything else (only the barrier is left, or a different bracket type is on top): no block can cross this position, so clear the stack and make \`i\` the new barrier.

**Complexity:** \`O(n)\` time, \`O(n)\` memory.

It took me 6 attempts. The full story is in Retry Stories.`,
    code: `/**
 * @param {string} s
 * @return {number}
 */
var longestBalanced = function (s) {
  const opening = { ')': '(', ']': '[', '}': '{' };
  const stack = [-1]; // bottom = barrier: a block cannot start at or before it
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!(ch in opening)) {
      stack.push(i);
      continue;
    }
    const top = stack[stack.length - 1];
    if (stack.length > 1 && s[top] === opening[ch]) {
      stack.pop();
      best = Math.max(best, i - stack[stack.length - 1]);
    } else {
      stack.length = 0;
      stack.push(i); // nothing balanced can cross this bracket
    }
  }
  return best;
};`,
    replies: [{ author: 'meera', after: 5, up: 3, content: 'The barrier trick is the cleanest way to do this. Great write-up, Riya!' }],
  },
  {
    key: 'sol-bracket-garden',
    author: 'vikram',
    problem: 'bracket-garden',
    language: 'java',
    daysAgo: 2,
    up: 3,
    title: 'Backtracking with two counters',
    content: `Build the row from left to right and track two numbers: beds **started** and beds **open**.

- Add \`(\` only if \`started < n\` and \`open < d\` (the sprinkler depth).
- Add \`)\` only if \`open > 0\`.
- When the row reaches length \`2n\` it is always valid, so record it.

Undo the last piece after each recursive call (\`deleteCharAt\`). Forgetting that cost me two attempts.

**Complexity:** proportional to the number of valid designs times \`2n\` to build each string.`,
    code: `class Solution {
    public List<String> bracketGarden(int n, int d) {
        List<String> designs = new ArrayList<>();
        plant(new StringBuilder(), 0, 0, n, d, designs);
        return designs;
    }

    private void plant(StringBuilder row, int started, int open, int n, int d, List<String> designs) {
        if (row.length() == 2 * n) {
            designs.add(row.toString());
            return;
        }
        if (started < n && open < d) {
            row.append('(');
            plant(row, started + 1, open + 1, n, d, designs);
            row.deleteCharAt(row.length() - 1);
        }
        if (open > 0) {
            row.append(')');
            plant(row, started, open - 1, n, d, designs);
            row.deleteCharAt(row.length() - 1);
        }
    }
}`,
    replies: [],
  },
  {
    key: 'sol-canteen-coins',
    author: 'ishaan',
    problem: 'canteen-coins',
    language: 'cpp',
    daysAgo: 3,
    up: 5,
    title: 'Bottom-up DP with a sentinel (no greedy!)',
    content: `\`best[x]\` = the fewest coins that pay exactly \`x\`.

- \`best[0] = 0\`
- \`best[x] = 1 + min(best[x - c])\` over every coin \`c <= x\`
- Use \`amount + 1\` as "impossible": with every coin worth at least 1, you never need more than \`amount\` coins.

The answer is \`best[amount]\`, or \`-1\` if it is still the sentinel.

**Complexity:** \`O(amount × coins)\` time, \`O(amount)\` memory.

Don't use \`0\` as the impossible marker: \`0\` is a real answer when \`amount = 0\`. That was my attempt 4.`,
    code: `class Solution {
public:
    int fewestCoins(vector<int>& coins, int amount) {
        const int NONE = amount + 1;  // more coins than could ever be needed
        vector<int> best(amount + 1, NONE);
        best[0] = 0;
        for (int x = 1; x <= amount; x++)
            for (int c : coins)
                if (c <= x && best[x - c] + 1 < best[x])
                    best[x] = best[x - c] + 1;
        return best[amount] == NONE ? -1 : best[amount];
    }
};`,
    replies: [{ author: 'diya', after: 14, up: 1, content: 'Nice explanation of the sentinel. Saving this for my DP revision week.' }],
  },
  {
    key: 'sol-compress-the-retry-log',
    author: 'sneha',
    problem: 'compress-the-retry-log',
    language: 'cpp',
    daysAgo: 11,
    up: 4,
    title: 'Run by run with to_string',
    content: `Walk the log one **maximal run** at a time:

1. From position \`i\`, move \`j\` forward while \`log[j] == log[i]\`.
2. Append the letter, plus \`to_string(j - i)\` if the run is longer than 1. Runs can need several digits!
3. Jump to \`i = j\`. The loop writes the last run too, so nothing is left over.

Return the compressed string only if it is **strictly** shorter than the log.

**Complexity:** \`O(n)\` time and memory.`,
    code: `class Solution {
public:
    string compressLog(string log) {
        string out;
        int n = log.size();
        for (int i = 0; i < n;) {
            int j = i;
            while (j < n && log[j] == log[i]) j++;
            out += log[i];
            if (j - i > 1) out += to_string(j - i);
            i = j;
        }
        return out.size() < log.size() ? out : log;
    }
};`,
    replies: [],
  },
];

export const THREADS = [
  {
    key: 'thread-12-week-plan',
    author: 'meera',
    daysAgo: 23,
    up: 9,
    tags: ['placements', 'dsa', 'resources'],
    title: 'My 12-week placement plan (and the one habit that made it work)',
    content: `I mentored 14 juniors last season and this is the plan that worked for most of them. Steal it, tweak it, retry it.

**Weeks 1-4: foundations**
- Arrays, strings, hashing, two pointers, sliding window
- 2 DSA problems + 10 aptitude questions a day

**Weeks 5-8: data structures**
- Linked lists, stacks and queues, trees, graphs (BFS, DFS, topological sort)
- One timed aptitude test every Saturday

**Weeks 9-12: the hard stuff + interviews**
- DP, recursion and backtracking, mixed sets
- Two mock interviews a week (friends are fine)

**The habit:** every Sunday I clear my Retry Queue *before* touching anything new. The problems you failed are the ones that hit your blind spots, and blind spots are exactly what interviews find.

What would you add?`,
    replies: [
      {
        author: 'ishaan',
        after: 4,
        up: 4,
        content: 'Clearing the Retry Queue first is such a good rule. I keep skipping my failed ones because they feel bad to open 😅',
        replies: [
          {
            author: 'meera',
            after: 2,
            up: 5,
            content: 'That feeling is exactly why they are worth it. Open one, reread your old code for two minutes, then retry. It gets easier after the first one.',
          },
        ],
      },
      {
        author: 'sneha',
        after: 11,
        up: 3,
        content: 'For mass recruiters (TCS, Infosys, Wipro) I would shift weeks 9-12 towards aptitude and verbal. Hard DP rarely shows up in those rounds.',
        replies: [{ author: 'meera', after: 1, up: 2, content: 'Fair point! Same skeleton, just change the ratio to 60% aptitude and 40% DSA in the last month.' }],
      },
      { author: 'rohan', after: 30, up: 1, content: 'Saving this. Second year here, starting week 1 today.' },
    ],
  },
  {
    key: 'thread-hidden-test-7',
    author: 'ishaan',
    daysAgo: 9,
    up: 6,
    tags: ['doubt', 'dsa'],
    title: 'Passing all samples, failing hidden test 7. How do you find the bug?',
    content: `Every single time: samples are green, then **Wrong Answer on hidden test 7**. I can't see the test, so I just stare at my code.

How do you all debug hidden tests without seeing them?`,
    replies: [
      {
        author: 'meera',
        after: 1,
        up: 7,
        content: `My checklist before every submit:

1. **Empty or single-element** input
2. **All values equal**
3. **Negative numbers** and zero
4. **Overflow**: does a sum need \`long long\`?
5. **Max constraints**: is the loop O(n²) when n = 10⁵?
6. **Duplicates**: does a map overwrite an earlier index?

Nine times out of ten it's #4 or #6.`,
        replies: [{ author: 'ishaan', after: 5, up: 3, content: 'It was #6! I was overwriting the first index in my map. Accepted on attempt 4, thank you!!' }],
      },
      {
        author: 'aarav',
        after: 3,
        up: 4,
        content: 'Another trick: write a dumb brute force, generate small random inputs and compare both outputs in a loop. The first mismatch *is* your hidden test.',
      },
      {
        author: 'demo',
        after: 7,
        up: 3,
        content: 'Also try the **Why did I fail?** button after a wrong submission. Retry Buddy looks at the failing case and gives a hint without spoiling the solution.',
      },
    ],
  },
  {
    key: 'thread-lcm-trick',
    author: 'diya',
    daysAgo: 14,
    up: 8,
    tags: ['aptitude'],
    title: 'Time & Work in 30 seconds: the LCM trick',
    content: `Stop adding fractions like 1/12 + 1/18. Use **total work = LCM of the days** instead.

**Example:** A finishes a job in 12 days and B in 18 days. How long do they take together?

- Total work = LCM(12, 18) = **36 units**
- A does 36 / 12 = **3 units a day**, B does 36 / 18 = **2 units a day**
- Together they do 5 units a day, so 36 / 5 = **7.2 days**

It also makes "A leaves after 4 days" questions easy: together they finish 4 × 5 = 20 units, and B does the remaining 16 units alone in 16 / 2 = **8 more days**.

It works for pipes and cisterns too. A leaking pipe just has *negative* units per hour.`,
    replies: [
      { author: 'sneha', after: 6, up: 2, content: 'This just saved me in a mock. Pipes with a leak used to take me two minutes.' },
      {
        author: 'kunal',
        after: 20,
        up: 2,
        content: 'Same idea works for Time-Speed-Distance: pick a convenient total distance and the speeds become integers.',
        replies: [{ author: 'diya', after: 2, up: 1, content: 'Exactly! Choose the total so that everything divides cleanly.' }],
      },
    ],
  },
  {
    key: 'thread-oa-checklist',
    author: 'sneha',
    daysAgo: 4,
    up: 4,
    tags: ['placements', 'aptitude'],
    title: 'Online assessment this Sunday. Last-minute checklist?',
    content: `My first big online assessment is on Sunday (aptitude + 2 coding questions). What would you revise in the last three days?

My plan right now:
- One timed aptitude test a day on Retryout
- Percentages, Profit & Loss and Time & Work (my weakest topics in Failure Insights)
- Two easy array or string problems a day to stay warm`,
    replies: [
      {
        author: 'diya',
        after: 2,
        up: 3,
        content: 'Solid plan. Also practise skipping: in a timed test, if a question takes more than 90 seconds, mark it and move on. Come back at the end.',
      },
      { author: 'kunal', after: 5, up: 2, content: 'Sleep beats one more mock. Seriously. And do calculations on the rough sheet, not in your head.' },
      {
        author: 'meera',
        after: 8,
        up: 2,
        content: 'Read both coding questions fully before writing anything. Most failed attempts I see come from misreading the output format.',
        replies: [{ author: 'sneha', after: 3, up: 0, content: 'Noted all three. I will post how it goes!' }],
      },
    ],
  },
  {
    key: 'thread-off-campus',
    author: 'kunal',
    daysAgo: 18,
    up: 7,
    tags: ['off-campus', 'resume', 'motivation'],
    title: 'Cold-applying off-campus: what actually got me replies',
    content: `My college has no campus placements, so I went off-campus. What worked after a lot of trial and error:

- **A one-page resume** with numbers ("cut page load from 4 s to 1.2 s"), not adjectives
- **Projects people can click**: a live link beats a long description
- **Referral requests with context**: "I built X with your team's open-source library" got far more replies than "please refer me"
- **Track everything** in a sheet: company, date, contact, status. Follow up once after a week.

Rejections are data. I changed one thing after every five of them.`,
    replies: [
      { author: 'ananya', after: 3, up: 3, content: '"One change every five rejections" is basically spaced repetition for job hunting. Love it.' },
      {
        author: 'rohan',
        after: 9,
        up: 1,
        content: 'How many applications did it take before the first interview call?',
        replies: [
          {
            author: 'kunal',
            after: 2,
            up: 2,
            content: 'Around 40. It sped up a lot once I fixed my resume: 2 calls from the next 15 applications.',
          },
        ],
      },
    ],
  },
  {
    key: 'thread-recursion-tree',
    author: 'vikram',
    daysAgo: 6,
    up: 5,
    tags: ['dsa', 'motivation'],
    title: 'Recursion finally clicked when I drew the call tree on paper',
    content: `I failed every backtracking problem for two weeks. What finally worked:

1. Pick a **tiny** input (n = 2 or 3)
2. Draw every call as a box with its arguments written inside
3. Mark where the base case returns and what gets *undone* on the way back

After drawing it once, I could see my bug: I added to the path but never removed from it, so every branch inherited garbage.

If recursion feels like magic, draw it. It stops being magic in about 15 minutes.`,
    replies: [
      { author: 'ananya', after: 5, up: 2, content: 'Same experience with trees. Drawing it for n = 3 is so underrated.' },
      { author: 'demo', after: 12, up: 3, content: 'The undo step is the whole trick of backtracking: choose, explore, un-choose.' },
    ],
  },
  {
    key: 'thread-project-pitch',
    author: 'ananya',
    daysAgo: 11,
    up: 6,
    tags: ['resume', 'interview'],
    title: 'Explaining a project in an interview: my 4-sentence structure',
    content: `Interviewers almost always ask "tell me about a project". This structure keeps me under a minute:

1. **Problem**: what was broken or missing?
2. **What I built**: the one-line version
3. **The hard part**: one technical decision and why I made it
4. **Result**: a number, if you have one

Then stop and let them ask. They pick the part they care about, and you get to go deep there.`,
    replies: [
      { author: 'vikram', after: 4, up: 2, content: 'The "stop and let them ask" part is what I always mess up. I talk for five minutes straight.' },
      {
        author: 'meera',
        after: 10,
        up: 3,
        content: "Great structure. I'd add one thing: know your project's weakest part and what you would change. That question comes up a lot.",
      },
    ],
  },
  {
    key: 'thread-bfs-dfs',
    author: 'aarav',
    daysAgo: 1,
    up: 3,
    tags: ['dsa', 'doubt', 'interview'],
    title: 'BFS or DFS? How do you decide quickly in an interview?',
    content: `I can write both, but I waste time deciding which one to use. My rules of thumb so far:

- **Shortest path, unweighted** → BFS
- **Explore everything or count components** → either one, DFS is shorter to write
- **Weighted edges** → neither, use Dijkstra

What am I missing?`,
    replies: [
      {
        author: 'meera',
        after: 2,
        up: 3,
        content: 'Add **topological order** → BFS with in-degrees (Kahn) or DFS post-order. And **0/1 weights** → BFS with a deque.',
        replies: [{ author: 'aarav', after: 1, up: 1, content: '0-1 BFS! I forgot that one exists. Adding it to my notes.' }],
      },
      {
        author: 'ishaan',
        after: 4,
        up: 2,
        content: 'Also think about recursion depth. A very deep graph can overflow the call stack with recursive DFS, so BFS or an explicit stack is safer.',
      },
    ],
  },
];

export const STORIES = [
  {
    key: 'story-phoenix',
    author: 'demo',
    problem: 'longest-balanced-block',
    attempts: 6,
    daysAgo: 2,
    up: 8,
    tags: ['dsa', 'motivation'],
    title: 'Six attempts on a Hard stack problem, and I finally get stacks',
    content: `**Attempts 1-2:** I only handled \`(\` and \`)\`. Wrong Answer as soon as \`[\` and \`{\` showed up.

**Attempt 3:** Runtime Error. I popped from an empty stack when the string started with a closing bracket.

**Attempts 4-5:** Wrong Answer on inputs like \`()[]\`. I measured each pair on its own instead of the whole block.

**What clicked:** push *indices*, not characters, and keep a barrier index at the bottom of the stack. When a pair matches, the block length is \`i - top\`. When it doesn't, the current index becomes the new barrier.

Attempt 6: **Accepted**, and the Phoenix badge with it. Retry Buddy's hint ("where does the block start?") was the turning point.`,
    replies: [
      { author: 'meera', after: 3, up: 4, content: 'This is what the Phoenix badge is for. Six attempts on a Hard and you now understand it better than people who got lucky on attempt 1.' },
      { author: 'ishaan', after: 6, up: 2, content: 'The empty-stack Runtime Error got me too. Congrats Riya!' },
    ],
  },
  {
    key: 'story-topo',
    author: 'aarav',
    problem: 'prerequisite-path',
    attempts: 3,
    daysAgo: 6,
    up: 5,
    tags: ['dsa'],
    title: 'Topological sort is not enough when the order has to be the smallest',
    content: `**Attempt 1:** Kahn's algorithm with a normal queue. It printed *a* valid order, just not *the* order the problem asked for. Wrong Answer.

**Attempt 2:** Switched to a min-heap but still returned the partial order when there was a cycle. Wrong Answer again.

**Attempt 3:** Min-heap + "if I popped fewer than n topics, return []". Accepted.

Lesson: read what the output must be *exactly*. "Any valid order" and "the smallest available topic at every step" are different problems.`,
    replies: [{ author: 'vikram', after: 8, up: 1, content: 'Attempt 2 is such a sneaky bug. Thanks for writing it down.' }],
  },
  {
    key: 'story-coins',
    author: 'ishaan',
    problem: 'canteen-coins',
    attempts: 5,
    daysAgo: 4,
    up: 7,
    tags: ['dsa', 'motivation'],
    title: 'Greedy failed, recursion timed out, DP finally worked',
    content: `It took me 5 attempts. The full journey:

1. **Greedy** (always take the biggest coin): Wrong Answer. With \`coins = [1, 7, 10]\` and \`amount = 14\`, greedy pays 10 + 1 + 1 + 1 + 1 but two 7s are enough.
2. **Plain recursion**: correct, but Time Limit Exceeded.
3. **Memoized recursion**: Runtime Error, the recursion got too deep for big amounts.
4. **Bottom-up DP** with \`0\` as the "impossible" marker: Wrong Answer, because 0 is a real answer when the amount is 0.
5. **Bottom-up DP** with a large sentinel: **Accepted!**

Every failure taught me exactly one thing. That's the whole point of this place, right?`,
    replies: [
      { author: 'diya', after: 2, up: 3, content: 'Five verdicts, five lessons. This should be pinned for every DP beginner.' },
      { author: 'rohan', after: 9, up: 1, content: 'The greedy counterexample is so clear. I would have fallen for it too.' },
    ],
  },
  {
    key: 'story-deques',
    author: 'ananya',
    problem: 'peak-confidence-window',
    attempts: 4,
    daysAgo: 9,
    up: 5,
    tags: ['dsa'],
    title: 'Two monotonic deques: my first Hard sliding window',
    content: `**Attempts 1-2:** Recomputed the max and min of every window. Time Limit Exceeded on the big tests.

**Attempt 3:** Got the max deque right but used the wrong comparison for the min deque. Wrong Answer.

**Attempt 4:** Two deques of indices, one decreasing (max) and one increasing (min), dropping the front when it slides out of the window. **Accepted** in O(n).

Drawing the deque contents for \`k = 3\` on paper made the comparison bug obvious.`,
    replies: [],
  },
  {
    key: 'story-garden',
    author: 'vikram',
    problem: 'bracket-garden',
    attempts: 4,
    daysAgo: 3,
    up: 4,
    tags: ['dsa', 'motivation'],
    title: 'Bracket Garden: 4 attempts and one missing undo',
    content: `**Attempt 1:** Generated every string of length 2n and filtered the valid ones. Time Limit Exceeded.

**Attempts 2-3:** Backtracking, but I forgot the depth limit \`d\` on one branch, and then forgot to remove the last character on the way back. Wrong Answer twice.

**Attempt 4:** Add \`(\` only when \`open < d\` and \`started < n\`, add \`)\` only when \`open > 0\`, and undo after each call. **Accepted.**

Drawing the call tree for n = 2 fixed it (I wrote about that in Discussions).`,
    replies: [{ author: 'ananya', after: 4, up: 2, content: 'Choose, explore, un-choose. Glad the drawing trick worked!' }],
  },
  {
    key: 'story-first-comeback',
    author: 'rohan',
    problem: 'budget-buddies',
    attempts: 3,
    daysAgo: 1,
    up: 6,
    tags: ['dsa', 'motivation'],
    title: 'My first ever comeback: 3 attempts on an Easy',
    content: `Second-year student here, and this is the first problem I failed and then solved.

- **Attempt 1:** Two nested loops, but I returned the pair with the smallest \`i\` instead of the smallest \`j\`. Wrong Answer.
- **Attempt 2:** Hash map, but I stored the price *before* checking it, so a snack paired with itself. Wrong Answer.
- **Attempt 3:** Look up \`budget - price\` first, then store the price only if it isn't there yet. **Accepted!**

Easy problems still have traps. Not quitting felt great.`,
    replies: [
      { author: 'meera', after: 2, up: 3, content: 'First comeback unlocked! The tie-breaking rule trips up a lot of people. Welcome to the club, Rohan.' },
      { author: 'kunal', after: 6, up: 1, content: 'This is how it starts. Keep going!' },
    ],
  },
  {
    key: 'story-digits',
    author: 'sneha',
    problem: 'compress-the-retry-log',
    attempts: 3,
    daysAgo: 12,
    up: 3,
    tags: ['dsa'],
    title: 'Runs longer than 9 broke my string compression',
    content: `- **Attempt 1:** I wrote the run length as a single character (\`'0' + count\`). Fine until a run of 12 letters showed up. Wrong Answer.
- **Attempt 2:** Fixed the digits, but forgot to write the last run after the loop. Wrong Answer.
- **Attempt 3:** \`to_string(count)\` and a loop that handles the final run too. **Accepted.**

Two classic string bugs in one problem. Never again (hopefully).`,
    replies: [],
  },
  {
    key: 'story-mentor',
    author: 'meera',
    problem: 'campus-escape',
    attempts: 2,
    daysAgo: 15,
    up: 6,
    tags: ['dsa', 'interview'],
    title: 'Four years of competitive programming, and a Hard still took me two tries',
    content: `I mentor a lot of you, so I want to be honest: my first submission on Campus Escape was **Wrong Answer**.

I ran Dijkstra on the grid with a single distance table. But reaching a cell *with* the unlock spent is not the same as reaching it *without*, so one state overwrote the other.

The fix: the state is \`(row, col, unlockUsed)\` with two distance tables. Accepted on attempt 2.

Failing is not a beginner thing. It's an everyone thing.`,
    replies: [{ author: 'ishaan', after: 5, up: 4, content: 'Needed to hear this today. Thank you, Meera.' }],
  },
  {
    key: 'story-offer',
    author: 'kunal',
    attempts: 9,
    daysAgo: 16,
    up: 9,
    tags: ['off-campus', 'interview', 'motivation'],
    title: '9 interviews, 8 rejections, 1 offer',
    content: `Not a coding problem, but it's my biggest retry story.

- **Rejections 1-3:** froze in the coding round
- **Rejections 4-6:** solved the problem but couldn't explain my approach
- **Rejections 7-8:** did well, then fumbled "tell me about yourself"
- **Interview 9:** offer! 🎉

Every rejection fixed exactly one thing. If you are at rejection 3, you're not failing. You're collecting data.`,
    replies: [
      { author: 'ananya', after: 1, up: 4, content: 'Congratulations!! "Collecting data" is going on my wall.' },
      { author: 'sneha', after: 3, up: 2, content: 'This is the motivation I needed before my OA. Congrats Kunal!' },
      { author: 'demo', after: 20, up: 2, content: 'Huge congrats! Saving this for the next time I get rejected.' },
    ],
  },
  {
    key: 'story-aptitude',
    author: 'diya',
    attempts: 5,
    daysAgo: 8,
    up: 6,
    tags: ['aptitude', 'motivation'],
    title: 'From 9/20 to 18/20 in five timed tests',
    content: `My first timed aptitude test here: **9/20**. I was spending three minutes on a single Probability question.

What changed over five tests:
1. After every test I opened the per-topic chart and practised only my two weakest topics
2. I learned shortcuts (the LCM trick for Time & Work, see my thread)
3. I started skipping anything over 90 seconds and coming back to it later

Test 5: **18/20**. The score report is brutally honest, and that's exactly why it works.`,
    replies: [{ author: 'sneha', after: 4, up: 2, content: 'Doing exactly this before my OA. Skipping at 90 seconds feels scary but it works.' }],
  },
];

export const DISCUSSIONS = [
  {
    key: 'disc-budget-tiebreak',
    author: 'aarav',
    problem: 'budget-buddies',
    daysAgo: 19,
    up: 5,
    content: 'Tip: the tie-breaking rule (smallest `j`, then smallest `i`) *is* the problem. A hash map that keeps the **first** index of each price handles both in one pass.',
    replies: [{ author: 'rohan', after: 430, up: 1, content: 'This would have saved me two attempts 😅' }],
  },
  {
    key: 'disc-budget-two-pointers',
    author: 'sneha',
    problem: 'budget-buddies',
    daysAgo: 10,
    up: 2,
    content: 'Is sorting + two pointers fine here? I get the right prices but the wrong indices.',
    replies: [
      {
        author: 'meera',
        after: 2,
        up: 3,
        content:
          'Sorting loses the original positions. You could sort `(price, index)` pairs, but getting "smallest `j` first" right is still painful. The one-pass hash map is simpler here.',
      },
    ],
  },
  {
    key: 'disc-campus-layers',
    author: 'diya',
    problem: 'campus-escape',
    daysAgo: 13,
    up: 4,
    content: 'For anyone stuck: the unlock changes the *state*, not just the cost. Picture the grid as two layers, and a locked room as a one-way staircase from layer 0 to layer 1.',
    replies: [{ author: 'vikram', after: 6, up: 2, content: 'The two-layer staircase picture is brilliant. It finally makes sense.' }],
  },
  {
    key: 'disc-crossing-pairs',
    author: 'vikram',
    problem: 'longest-balanced-block',
    daysAgo: 3,
    up: 2,
    content: 'Is `([)]` balanced? The pairs cross, so no, right?',
    replies: [
      {
        author: 'demo',
        after: 1,
        up: 2,
        content: 'Right, pairs are not allowed to cross. `([)]` has no balanced substring at all, so its answer is `0`.',
      },
    ],
  },
  {
    key: 'disc-coins-zero',
    author: 'ananya',
    problem: 'canteen-coins',
    daysAgo: 7,
    up: 3,
    content: 'Watch out: `amount = 0` must return `0`, not `-1`.',
    replies: [{ author: 'ishaan', after: 70, up: 2, content: 'Learned this one the hard way (attempt 4 😅)' }],
  },
  {
    key: 'disc-compress-equal',
    author: 'rohan',
    problem: 'compress-the-retry-log',
    daysAgo: 5,
    up: 1,
    content: 'If the compressed string has the same length as the log, we return the log unchanged, right?',
    replies: [
      {
        author: 'sneha',
        after: 1,
        up: 2,
        content: 'Yes, it has to be strictly shorter. `aabb` compresses to `a2b2`, which has the same length, so the answer is `aabb`.',
      },
    ],
  },
  {
    key: 'disc-prereq-duplicates',
    author: 'kunal',
    problem: 'prerequisite-path',
    daysAgo: 8,
    up: 2,
    content: 'Do duplicate pairs need special handling? I was deduplicating with a set.',
    replies: [
      {
        author: 'aarav',
        after: 3,
        up: 2,
        content: 'No need. If you add one edge and one in-degree per pair, each duplicate is also removed exactly once, so the counts still reach 0 at the right time.',
      },
    ],
  },
];
