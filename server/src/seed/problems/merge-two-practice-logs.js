export default {
  title: 'Merge Two Practice Logs',
  slug: 'merge-two-practice-logs',
  difficulty: 'Easy',
  topics: ['Linked List'],
  companyTags: ['Microsoft', 'Infosys', 'Accenture'],
  order: 6,
  description: `
Priya and Dev are study partners for the upcoming placement season. Each of them keeps a practice log as a singly linked list of **day numbers** on which they solved problems, in **non-decreasing** order. A day can appear several times in the same log (one entry per solved problem), and both of them may have practised on the same day.

For their joint progress report they need the list of days on which **at least one of them** practised, with every day appearing **exactly once**.

Given the heads \`a\` and \`b\` of the two logs, return the head of a single linked list that contains every distinct day number found in either log exactly once, in **increasing** order. Either log may be empty; if both are empty, return an empty list.
`,
  constraints: `
- The number of nodes in each list is in the range \`[0, 1500]\`.
- \`0 <= node.val <= 10^9\`
- Both \`a\` and \`b\` are sorted in non-decreasing order.
`,
  signature: {
    functionName: 'mergeLogs',
    params: [
      { name: 'a', type: 'ListNode' },
      { name: 'b', type: 'ListNode' },
    ],
    returnType: 'ListNode',
  },
  examples: [
    {
      args: [
        [1, 3, 3, 8],
        [2, 3, 9],
      ],
      output: [1, 2, 3, 8, 9],
      explanation: 'Day 3 appears twice in the first log and once in the second, but the report lists it only once.',
    },
    {
      args: [[], [4, 4, 4]],
      output: [4],
      explanation: 'Priya did not practise at all, and Dev practised only on day 4.',
    },
    {
      args: [
        [5, 6],
        [1, 2],
      ],
      output: [1, 2, 5, 6],
      explanation: "All of Dev's days come before Priya's, so his log comes first in the report.",
    },
  ],
  hints: [
    'Both logs are already sorted. Which of the two current heads must come first in the report?',
    'Walk the two lists together like the merge step of merge sort, always taking the smaller current day. A dummy node at the front of the result makes appending easy.',
    'Before appending a day, compare it with the last day you appended: skip it if they are equal. This one check removes duplicates inside a log as well as across the two logs.',
  ],
  solution: `
### Approach: merge step with a "last appended" check

1. Create a \`dummy\` node and a pointer \`tail = dummy\` to the end of the result.
2. While at least one list still has nodes, take the smaller current day: use \`a\` if \`b\` is empty or \`a.val <= b.val\`, otherwise use \`b\`, and advance that list.
3. Append the day only if the result is still empty (\`tail == dummy\`) or \`tail.val\` differs from it. Because days arrive in non-decreasing order, equal days always arrive one after another, so comparing with the last appended day is enough.
4. Return \`dummy.next\`.

The result uses new nodes here; reusing the existing nodes also works if you set the last node's \`next\` to null at the end.

**Complexity:** \`O(n + m)\` time; \`O(1)\` extra space apart from the output.

**Retry tip:** the common mistake is skipping a day only when both heads are equal, which removes duplicates across the logs but not inside one log. Test \`a = [2, 2], b = []\`: the answer is \`[2]\`, not \`[2, 2]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    ListNode* mergeLogs(ListNode* a, ListNode* b) {
        ListNode dummy;
        ListNode* tail = &dummy;
        while (a || b) {
            int day;
            if (!b || (a && a->val <= b->val)) {
                day = a->val;
                a = a->next;
            } else {
                day = b->val;
                b = b->next;
            }
            // days arrive in order, so a repeat is always equal to the last appended day
            if (tail == &dummy || tail->val != day) {
                tail->next = new ListNode(day);
                tail = tail->next;
            }
        }
        return dummy.next;
    }
};
`,
    java: `
class Solution {
    public ListNode mergeLogs(ListNode a, ListNode b) {
        ListNode dummy = new ListNode();
        ListNode tail = dummy;
        while (a != null || b != null) {
            int day;
            if (b == null || (a != null && a.val <= b.val)) {
                day = a.val;
                a = a.next;
            } else {
                day = b.val;
                b = b.next;
            }
            // days arrive in order, so a repeat is always equal to the last appended day
            if (tail == dummy || tail.val != day) {
                tail.next = new ListNode(day);
                tail = tail.next;
            }
        }
        return dummy.next;
    }
}
`,
    python: `
class Solution:
    def mergeLogs(self, a: Optional[ListNode], b: Optional[ListNode]) -> Optional[ListNode]:
        dummy = ListNode()
        tail = dummy
        while a or b:
            if not b or (a and a.val <= b.val):
                day, a = a.val, a.next
            else:
                day, b = b.val, b.next
            # days arrive in order, so a repeat is always equal to the last appended day
            if tail is dummy or tail.val != day:
                tail.next = ListNode(day)
                tail = tail.next
        return dummy.next
`,
    javascript: `
/**
 * @param {ListNode | null} a
 * @param {ListNode | null} b
 * @return {ListNode | null}
 */
var mergeLogs = function (a, b) {
  const dummy = new ListNode();
  let tail = dummy;
  while (a || b) {
    let day;
    if (!b || (a && a.val <= b.val)) {
      day = a.val;
      a = a.next;
    } else {
      day = b.val;
      b = b.next;
    }
    // days arrive in order, so a repeat is always equal to the last appended day
    if (tail === dummy || tail.val !== day) {
      tail.next = new ListNode(day);
      tail = tail.next;
    }
  }
  return dummy.next;
};
`,
  },
  reference(a, b) {
    return [...new Set([...a, ...b])].sort((x, y) => x - y);
  },
  tests(kit) {
    const sortedLog = (n, lo, hi) => kit.array(n, lo, hi).sort((x, y) => x - y);
    return [
      { label: 'Both logs empty', args: [[], []] },
      { label: 'Second log empty', args: [[1, 2, 4], []] },
      { label: 'First log empty, repeats inside', args: [[], [3, 3, 8, 8, 8]] },
      { label: 'Trap: repeats inside one log', args: [[2, 2, 2, 5, 5], [3]] },
      { label: 'Identical logs', args: [[1, 4, 9, 16], [1, 4, 9, 16]] },
      { label: 'Every entry is the same day', args: [[7, 7, 7], [7, 7]] },
      { label: 'One log entirely after the other', args: [[40, 41, 41, 45], [1, 2, 2, 3]] },
      { label: 'Day 0 and very large days', args: [[0, 0, 1000000000], [0, 999999999, 1000000000]] },
      { label: 'Random logs with many repeats', args: [sortedLog(1400, 1, 300), sortedLog(1100, 1, 300)] },
      { label: 'Large: random spread-out days', args: [sortedLog(1500, 1, 1000000), sortedLog(1500, 1, 1000000)] },
      { label: 'Large: long log and a short one', args: [sortedLog(1500, 1, 5000), sortedLog(5, 1, 5000)] },
    ];
  },
};
