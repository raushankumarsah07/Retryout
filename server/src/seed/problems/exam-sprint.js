export default {
  title: 'Exam Sprint',
  slug: 'exam-sprint',
  difficulty: 'Medium',
  topics: ['Sorting/Searching'],
  companyTags: ['Amazon', 'Google', 'Zoho'],
  order: 19,
  description: `
The DBMS end-semester exam is \`days\` days away and Kabir has not opened the textbook yet. Each chapter builds on the previous one, so he must read them strictly in order. Chapter \`i\` has \`pages[i]\` pages.

His sprint plan follows three rules:

- Each day he reads a contiguous block of **whole** chapters, starting exactly where he stopped the day before. A chapter is never split across two days.
- A day may be a rest day on which he reads nothing (\`0\` pages).
- Every chapter must be finished by the end of day \`days\`.

The **heaviest day** of a plan is the day on which he reads the most pages. Return the **smallest possible number of pages on the heaviest day** over all valid plans.
`,
  constraints: `
- \`1 <= pages.length <= 10^5\`
- \`1 <= pages[i] <= 10^4\`
- \`1 <= days <= 10^5\`
`,
  signature: {
    functionName: 'sprintPages',
    params: [
      { name: 'pages', type: 'int[]' },
      { name: 'days', type: 'int' },
    ],
    returnType: 'int',
  },
  examples: [
    {
      args: [[30, 10, 40, 20, 50], 3],
      output: 60,
      explanation:
        'Read `30 + 10` pages on day 1, `40 + 20` on day 2 and `50` on day 3. No plan keeps every day at 59 pages or fewer.',
    },
    {
      args: [[12, 3, 8], 5],
      output: 12,
      explanation: 'One chapter per day plus two rest days works, and the 12-page chapter alone already fills a day.',
    },
    {
      args: [[6, 1, 1, 1, 1, 6], 2],
      output: 8,
      explanation: 'Read the first three chapters (8 pages) on day 1 and the last three (8 pages) on day 2.',
    },
  ],
  hints: [
    'Turn the question around: if Kabir could read at most `L` pages per day, how would you check in one pass whether `days` days are enough?',
    'For a fixed limit, greedily keep reading the next chapter while it still fits into today, and start a new day only when it does not. If a limit works, every larger limit works too.',
    'So the answer is the smallest feasible limit: binary search it between `max(pages)` and `sum(pages)`, running the greedy check at each step.',
  ],
  solution: `
### Approach: binary search on the answer

Checking a candidate answer is much easier than finding it directly, and feasibility is monotonic, so we binary search over the daily page limit.

1. **Check a limit \`L\`.** Walk through the chapters, adding each one to today while today's total stays at most \`L\`; otherwise start a new day with that chapter. Count the days used. Greedy is optimal here: filling today as much as possible never leaves Kabir further behind than any other plan.
2. Using fewer than \`days\` days is fine, because the remaining days can be rest days. So \`L\` is feasible exactly when \`daysNeeded(L) <= days\`.
3. If \`L\` is feasible, so is \`L + 1\`. The answer is the smallest feasible \`L\`.
4. No limit below \`max(pages)\` can work (that chapter must fit into a single day), and \`sum(pages)\` always works (read everything on day 1). Binary search on \`[max(pages), sum(pages)]\`: if \`mid\` is feasible set \`hi = mid\`, otherwise \`lo = mid + 1\`, until \`lo == hi\`.

Trying every limit one by one, or a DP over (chapter, day) pairs, is far too slow for \`10^5\` chapters; the binary search needs only about 30 greedy passes.

**Complexity:** \`O(n log S)\` time, where \`S = sum(pages)\`, and \`O(1)\` extra space.

**Retry tip:** the greedy check quietly "fits" a chapter bigger than the limit by opening a new day for it. If the search starts at \`lo = 1\`, \`pages = [2, 9]\` with \`days = 3\` returns \`1\` instead of \`9\`. Start the search at \`max(pages)\`, or make the check reject a chapter that does not fit into an empty day.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int sprintPages(vector<int>& pages, int days) {
        // The biggest chapter must fit into one day; reading everything on day 1 always works.
        int lo = *max_element(pages.begin(), pages.end());
        int hi = accumulate(pages.begin(), pages.end(), 0);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (daysNeeded(pages, mid) <= days) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }

private:
    // Greedy: keep adding chapters to today while they fit under the limit.
    int daysNeeded(const vector<int>& pages, int limit) {
        int used = 1, today = 0;
        for (int p : pages) {
            if (today + p > limit) {
                used++;
                today = 0;
            }
            today += p;
        }
        return used;
    }
};
`,
    java: `
class Solution {
    public int sprintPages(int[] pages, int days) {
        // The biggest chapter must fit into one day; reading everything on day 1 always works.
        int lo = 0, hi = 0;
        for (int p : pages) {
            lo = Math.max(lo, p);
            hi += p;
        }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (daysNeeded(pages, mid) <= days) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }

    // Greedy: keep adding chapters to today while they fit under the limit.
    private int daysNeeded(int[] pages, int limit) {
        int used = 1, today = 0;
        for (int p : pages) {
            if (today + p > limit) {
                used++;
                today = 0;
            }
            today += p;
        }
        return used;
    }
}
`,
    python: `
class Solution:
    def sprintPages(self, pages: List[int], days: int) -> int:
        def days_needed(limit: int) -> int:
            # Greedy: keep adding chapters to today while they fit under the limit.
            used, today = 1, 0
            for p in pages:
                if today + p > limit:
                    used += 1
                    today = 0
                today += p
            return used

        # The biggest chapter must fit into one day; reading everything on day 1 always works.
        lo, hi = max(pages), sum(pages)
        while lo < hi:
            mid = (lo + hi) // 2
            if days_needed(mid) <= days:
                hi = mid
            else:
                lo = mid + 1
        return lo
`,
    javascript: `
/**
 * @param {number[]} pages
 * @param {number} days
 * @return {number}
 */
var sprintPages = function (pages, days) {
  // Greedy: keep adding chapters to today while they fit under the limit.
  const daysNeeded = (limit) => {
    let used = 1;
    let today = 0;
    for (const p of pages) {
      if (today + p > limit) {
        used += 1;
        today = 0;
      }
      today += p;
    }
    return used;
  };

  // The biggest chapter must fit into one day; reading everything on day 1 always works.
  let lo = 0;
  let hi = 0;
  for (const p of pages) {
    lo = Math.max(lo, p);
    hi += p;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (daysNeeded(mid) <= days) hi = mid;
    else lo = mid + 1;
  }
  return lo;
};
`,
  },
  reference(pages, days) {
    const daysNeeded = (limit) => {
      let used = 1;
      let today = 0;
      for (const p of pages) {
        if (today + p > limit) {
          used += 1;
          today = 0;
        }
        today += p;
      }
      return used;
    };
    let lo = 0;
    let hi = 0;
    for (const p of pages) {
      lo = Math.max(lo, p);
      hi += p;
    }
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (daysNeeded(mid) <= days) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  },
  tests(kit) {
    return [
      { label: 'Single chapter', args: [[4096], 3] },
      { label: 'Trap: more days than chapters', args: [[120, 45, 300, 80], 9] },
      { label: 'Trap: huge chapter at the end', args: [[...kit.array(30, 1, 100), 10000], 3] },
      { label: 'Everything in one day', args: [kit.array(60, 1, 10000), 1] },
      { label: 'Exactly one chapter per day', args: [kit.array(40, 1, 10000), 40] },
      { label: 'All chapters the same length', args: [Array(45).fill(250), 7] },
      { label: 'Huge chapter first', args: [[9999, ...kit.array(50, 500, 1500)], 4] },
      { label: 'Maximum days, few chapters', args: [kit.array(5, 1, 10000), 100000] },
      { label: 'Large random', args: [kit.array(10000, 1, 10000), 37] },
      { label: 'Large, many short chapters', args: [kit.array(6000, 1, 500), 1500] },
      { label: 'Large, just two days', args: [kit.array(4000, 1, 10000), 2] },
    ];
  },
};
