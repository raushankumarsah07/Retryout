export default {
  title: 'Merge Interview Slots',
  slug: 'merge-interview-slots',
  difficulty: 'Medium',
  topics: ['Sorting/Searching', 'Arrays'],
  companyTags: ['Microsoft', 'Accenture', 'Zoho'],
  order: 20,
  description: `
It is placement week, and one interview panel runs back-to-back rounds in Room 204. Each interview occupies a slot \`[start, end]\`, measured in minutes from the start of the drive. The slots are listed in no particular order and may overlap (two panelists sometimes interview in parallel). A slot can even have zero length (\`start == end\`) for a quick document check.

Neha from the placement cell wants to post the room's **busy blocks** on the notice board. The panel needs at least \`buffer\` free minutes to reset the room, so a free gap shorter than that does not count as free time.

- Two slots \`[s1, e1]\` and \`[s2, e2]\` with \`s1 <= s2\` are **linked** if \`s2 - e1 < buffer\`. In words, they overlap, touch, or leave a gap shorter than \`buffer\` minutes. A gap of exactly \`buffer\` minutes keeps them apart.
- Links chain: if slot A is linked to B and B is linked to C, then all three belong to the same busy block, even if A and C are not linked directly.
- A busy block is reported as \`[earliest start, latest end]\` over all of its slots.

Return the list of busy blocks **sorted by start time**.
`,
  constraints: `
- \`1 <= slots.length <= 10^4\`
- \`slots[i].length == 2\`
- \`0 <= slots[i][0] <= slots[i][1] <= 10^6\`
- \`1 <= buffer <= 10^6\`
`,
  signature: {
    functionName: 'mergeSlots',
    params: [
      { name: 'slots', type: 'int[][]' },
      { name: 'buffer', type: 'int' },
    ],
    returnType: 'int[][]',
  },
  examples: [
    {
      args: [[[60, 90], [10, 40], [45, 50], [100, 130]], 10],
      output: [[10, 50], [60, 90], [100, 130]],
      explanation:
        'The 5-minute gap between `[10,40]` and `[45,50]` is shorter than the buffer, so they merge. The other two gaps are exactly 10 minutes, which counts as free time.',
    },
    {
      args: [[[0, 100], [20, 30], [105, 110]], 6],
      output: [[0, 110]],
      explanation:
        '`[20,30]` lies inside `[0,100]`. The room is then free from minute 100 to 105, only 5 minutes, so `[105,110]` joins the same block.',
    },
    {
      args: [[[30, 45], [5, 5], [5, 8], [8, 12], [13, 20]], 1],
      output: [[5, 12], [13, 20], [30, 45]],
      explanation:
        'With `buffer = 1` only overlapping or touching slots merge, so `[5,5]`, `[5,8]` and `[8,12]` form one block, while the 1-minute gap before `[13,20]` keeps it separate.',
    },
  ],
  hints: [
    'Sort the slots by start time. Once they are sorted, which block can the next slot possibly join?',
    'Track the current block\'s start and the latest end seen in it so far. The next slot joins exactly when `start - latestEnd < buffer`; otherwise the current block is finished for good.',
    'When a slot joins, set the block end to `max(blockEnd, end)`, not just `end`: a short slot can sit completely inside a long one.',
  ],
  solution: `
### Approach: sort by start, then sweep

After sorting by start time, a block can only grow at its right edge, so one left-to-right pass is enough.

1. Sort the slots by \`start\`.
2. Keep the output list of blocks. The last block is the open one, and its end is the **latest** end among its slots.
3. For each slot \`[s, e]\` in sorted order:
   - if a block is open and \`s - blockEnd < buffer\`, the slot joins it: \`blockEnd = max(blockEnd, e)\`;
   - otherwise start a new block \`[s, e]\`.
4. Why comparing with \`blockEnd\` is enough: the new slot starts no earlier than every slot in the open block, so it is linked to some slot of the block exactly when it is linked to the one that ends latest. If it is not linked, every later slot starts even later, so nothing can bridge back and the block is closed.

Checking every pair of slots and merging connected groups also works, but it costs \`O(n^2)\`. Sorting does the heavy lifting in \`O(n log n)\`.

**Complexity:** \`O(n log n)\` time for sorting and \`O(n)\` extra space for the result.

**Retry tip:** when a slot joins, the block end must become the maximum end, not the end of the slot you just read. For \`slots = [[1,10],[2,3],[12,14]]\` and \`buffer = 3\` the answer is \`[[1,14]]\`, but overwriting the end with \`3\` splits off \`[12,14]\` as a separate block.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<vector<int>> mergeSlots(vector<vector<int>>& slots, int buffer) {
        sort(slots.begin(), slots.end());
        vector<vector<int>> blocks;
        for (const auto& s : slots) {
            // Join the open block if the gap since its latest end is shorter than the buffer.
            if (!blocks.empty() && s[0] - blocks.back()[1] < buffer) {
                blocks.back()[1] = max(blocks.back()[1], s[1]);
            } else {
                blocks.push_back({s[0], s[1]});
            }
        }
        return blocks;
    }
};
`,
    java: `
class Solution {
    public int[][] mergeSlots(int[][] slots, int buffer) {
        Arrays.sort(slots, (x, y) -> Integer.compare(x[0], y[0]));
        List<int[]> blocks = new ArrayList<>();
        for (int[] s : slots) {
            int[] open = blocks.isEmpty() ? null : blocks.get(blocks.size() - 1);
            // Join the open block if the gap since its latest end is shorter than the buffer.
            if (open != null && s[0] - open[1] < buffer) {
                open[1] = Math.max(open[1], s[1]);
            } else {
                blocks.add(new int[] {s[0], s[1]});
            }
        }
        return blocks.toArray(new int[0][]);
    }
}
`,
    python: `
class Solution:
    def mergeSlots(self, slots: List[List[int]], buffer: int) -> List[List[int]]:
        blocks = []
        for start, end in sorted(slots):
            # Join the open block if the gap since its latest end is shorter than the buffer.
            if blocks and start - blocks[-1][1] < buffer:
                blocks[-1][1] = max(blocks[-1][1], end)
            else:
                blocks.append([start, end])
        return blocks
`,
    javascript: `
/**
 * @param {number[][]} slots
 * @param {number} buffer
 * @return {number[][]}
 */
var mergeSlots = function (slots, buffer) {
  const sorted = [...slots].sort((x, y) => x[0] - y[0]);
  const blocks = [];
  for (const [start, end] of sorted) {
    const open = blocks[blocks.length - 1];
    // Join the open block if the gap since its latest end is shorter than the buffer.
    if (open && start - open[1] < buffer) open[1] = Math.max(open[1], end);
    else blocks.push([start, end]);
  }
  return blocks;
};
`,
  },
  reference(slots, buffer) {
    const sorted = slots.map(([s, e]) => [s, e]).sort((x, y) => x[0] - y[0]);
    const blocks = [];
    for (const [start, end] of sorted) {
      const open = blocks[blocks.length - 1];
      if (open && start - open[1] < buffer) open[1] = Math.max(open[1], end);
      else blocks.push([start, end]);
    }
    return blocks;
  },
  tests(kit) {
    // n random slots of length 0..maxLen placed inside [0, horizon].
    const randomSlots = (n, horizon, maxLen) =>
      Array.from({ length: n }, () => {
        const len = kit.int(0, maxLen);
        const start = kit.int(0, horizon - len);
        return [start, start + len];
      });
    // Back-to-back rounds where most gaps are shorter than the buffer, with some slots nested inside others.
    const busyDay = (n, buffer) => {
      const out = [];
      let t = kit.int(0, 1000);
      while (out.length < n) {
        const len = kit.int(5, 60);
        out.push([t, t + len]);
        if (out.length < n && kit.bool(0.2)) {
          const s = kit.int(t, t + len);
          out.push([s, kit.int(s, t + len)]);
        }
        t += len + (kit.bool(0.97) ? kit.int(0, buffer - 1) : kit.int(buffer, 4 * buffer));
      }
      return kit.shuffle(out);
    };
    const spaced = Array.from({ length: 40 }, (_, i) => [i * 50, i * 50 + kit.int(0, 40)]);
    return [
      { label: 'Single slot', args: [[[480, 540]], 15] },
      { label: 'Zero-length slots', args: [[[7, 7], [9, 9], [7, 7]], 2] },
      { label: 'Trap: gap exactly equals the buffer', args: [[[75, 90], [0, 30], [104, 120], [45, 60]], 15] },
      {
        label: 'Trap: long slot hides short ones',
        args: [[[120, 130], [100, 400], [300, 310], [405, 420], [150, 160], [450, 455]], 10],
      },
      { label: 'Same start, different ends', args: [[[50, 55], [50, 90], [50, 50], [95, 99]], 5] },
      { label: 'Duplicate slots', args: [[[10, 20], [10, 20], [10, 20], [40, 45], [40, 45]], 20] },
      { label: 'Huge buffer merges everything', args: [kit.shuffle(spaced), 1000000] },
      { label: 'Nothing merges', args: [kit.shuffle(spaced.map(([s, e]) => [s, Math.min(e, s + 30)])), 1] },
      { label: 'Extreme times', args: [[[1000000, 1000000], [0, 0], [999999, 1000000], [0, 1]], 999998] },
      { label: 'Large random slots', args: [randomSlots(3500, 1000000, 300), 60] },
      { label: 'Large busy day with long chains', args: [busyDay(2500, 30), 30] },
    ];
  },
};
