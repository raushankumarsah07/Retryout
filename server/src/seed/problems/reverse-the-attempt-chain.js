export default {
  title: 'Reverse the Attempt Chain',
  slug: 'reverse-the-attempt-chain',
  difficulty: 'Easy',
  topics: ['Linked List'],
  companyTags: ['Amazon', 'Wipro', 'HCL'],
  order: 5,
  description: `
Retryout stores the scores of all your attempts at a problem as a singly linked list, oldest attempt first. A **negative** score marks a failed attempt; zero and positive scores are not failures.

The *Comeback Replay* screen shows the rough part of your journey backwards: the stretch of the chain that starts at the **first failed attempt** and ends at the **last failed attempt** (both included) is reversed, while every node before and after that stretch keeps its place.

Given the \`head\` of the chain, reverse that stretch and return the head of the resulting list. If the chain has fewer than two failed attempts, return it unchanged.
`,
  constraints: `
- The number of nodes is in the range \`[0, 3000]\`.
- \`-10^4 <= node.val <= 10^4\`
`,
  signature: { functionName: 'reverseFailedStretch', params: [{ name: 'head', type: 'ListNode' }], returnType: 'ListNode' },
  examples: [
    {
      args: [[7, -2, 5, 9, -4, 8]],
      output: [7, -4, 9, 5, -2, 8],
      explanation: 'The failed attempts are -2 and -4, so the stretch [-2, 5, 9, -4] is reversed. The 7 before it and the 8 after it stay in place.',
    },
    {
      args: [[3, -1, 6]],
      output: [3, -1, 6],
      explanation: 'There is only one failed attempt, so the chain is returned unchanged.',
    },
    {
      args: [[-5, 0, -3, 0]],
      output: [-3, 0, -5, 0],
      explanation:
        'Zero is not a failure, so the stretch is [-5, 0, -3] and the final 0 stays in place. The stretch starts at the head, so the returned head is now -3.',
    },
  ],
  hints: [
    'First find the positions of the first and the last negative value in one pass over the list.',
    'To reconnect a reversed piece you need the node just before it. A dummy node placed in front of the head removes the special case where the stretch starts at the head.',
    'Reverse the nodes of the stretch with the usual `prev` / `cur` / `next` loop, then link the node before the stretch to the new front, and the old front (now the last node of the stretch) to the node that followed the stretch.',
  ],
  solution: `
### Approach: locate the stretch, then reverse it in place

1. Walk the list once and record \`first\` and \`last\`, the positions of the first and last negative values. If there are fewer than two failures (\`first == last\`), return \`head\` as it is.
2. Put a \`dummy\` node in front of \`head\` and walk to \`before\`, the node just before position \`first\`.
3. Remember \`tail = before.next\`: it is the first node of the stretch and becomes its last node after reversing.
4. Reverse the \`last - first + 1\` nodes starting at \`tail\` with the classic \`prev / cur / next\` loop. When the loop ends, \`prev\` is the new front of the stretch and \`cur\` is the node after it.
5. Reconnect with \`before.next = prev\` and \`tail.next = cur\`, then return \`dummy.next\`.

**Complexity:** \`O(n)\` time and \`O(1)\` extra space.

**Retry tip:** the common mistake is keeping the old head when the stretch starts at the very first node. Test \`[-1, 2, -3, 4]\`: the answer is \`[-3, 2, -1, 4]\`, so the returned head must change.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    ListNode* reverseFailedStretch(ListNode* head) {
        int first = -1, last = -1, idx = 0;
        for (ListNode* p = head; p; p = p->next, idx++) {
            if (p->val < 0) {
                if (first < 0) first = idx;
                last = idx;
            }
        }
        if (first == last) return head;  // fewer than two failed attempts
        ListNode dummy(0, head);
        ListNode* before = &dummy;
        for (int i = 0; i < first; i++) before = before->next;
        ListNode* tail = before->next;  // becomes the last node of the reversed stretch
        ListNode* prev = nullptr;
        ListNode* cur = tail;
        for (int i = first; i <= last; i++) {
            ListNode* nxt = cur->next;
            cur->next = prev;
            prev = cur;
            cur = nxt;
        }
        before->next = prev;
        tail->next = cur;
        return dummy.next;
    }
};
`,
    java: `
class Solution {
    public ListNode reverseFailedStretch(ListNode head) {
        int first = -1, last = -1, idx = 0;
        for (ListNode p = head; p != null; p = p.next, idx++) {
            if (p.val < 0) {
                if (first < 0) first = idx;
                last = idx;
            }
        }
        if (first == last) return head;  // fewer than two failed attempts
        ListNode dummy = new ListNode(0, head);
        ListNode before = dummy;
        for (int i = 0; i < first; i++) before = before.next;
        ListNode tail = before.next;  // becomes the last node of the reversed stretch
        ListNode prev = null, cur = tail;
        for (int i = first; i <= last; i++) {
            ListNode nxt = cur.next;
            cur.next = prev;
            prev = cur;
            cur = nxt;
        }
        before.next = prev;
        tail.next = cur;
        return dummy.next;
    }
}
`,
    python: `
class Solution:
    def reverseFailedStretch(self, head: Optional[ListNode]) -> Optional[ListNode]:
        first = last = -1
        node, idx = head, 0
        while node:
            if node.val < 0:
                if first < 0:
                    first = idx
                last = idx
            node, idx = node.next, idx + 1
        if first == last:  # fewer than two failed attempts
            return head
        dummy = ListNode(0, head)
        before = dummy
        for _ in range(first):
            before = before.next
        tail = before.next  # becomes the last node of the reversed stretch
        prev, cur = None, tail
        for _ in range(last - first + 1):
            nxt = cur.next
            cur.next = prev
            prev, cur = cur, nxt
        before.next = prev
        tail.next = cur
        return dummy.next
`,
    javascript: `
/**
 * @param {ListNode | null} head
 * @return {ListNode | null}
 */
var reverseFailedStretch = function (head) {
  let first = -1;
  let last = -1;
  let idx = 0;
  for (let p = head; p; p = p.next, idx++) {
    if (p.val < 0) {
      if (first < 0) first = idx;
      last = idx;
    }
  }
  if (first === last) return head; // fewer than two failed attempts
  const dummy = new ListNode(0, head);
  let before = dummy;
  for (let i = 0; i < first; i++) before = before.next;
  const tail = before.next; // becomes the last node of the reversed stretch
  let prev = null;
  let cur = tail;
  for (let i = first; i <= last; i++) {
    const nxt = cur.next;
    cur.next = prev;
    prev = cur;
    cur = nxt;
  }
  before.next = prev;
  tail.next = cur;
  return dummy.next;
};
`,
  },
  reference(head) {
    const first = head.findIndex((v) => v < 0);
    const last = head.findLastIndex((v) => v < 0);
    if (first === last) return head;
    return [...head.slice(0, first), ...head.slice(first, last + 1).reverse(), ...head.slice(last + 1)];
  },
  tests(kit) {
    const nonNegative = (n) => kit.array(n, 0, 1000);
    const scattered = [...nonNegative(500), ...kit.array(2000, -1000, 1000), ...nonNegative(500)];
    const farApart = nonNegative(3000);
    farApart[2] = -kit.int(1, 1000);
    farApart[2995] = -kit.int(1, 1000);
    return [
      { label: 'Empty chain', args: [[]] },
      { label: 'Single failed attempt', args: [[-3]] },
      { label: 'No failures at all', args: [[4, 0, 9, 3, 0, 2]] },
      { label: 'Exactly one failure', args: [[8, 1, -6, 2, 9]] },
      { label: 'Two neighbouring failures', args: [[4, -1, -2, 5]] },
      { label: 'Trap: stretch starts at the head', args: [[-1, 2, -3, 4]] },
      { label: 'Trap: zero is not a failure', args: [[0, -2, 6, 0, -9, 3, 0, 5]] },
      { label: 'Failures at both ends', args: [[-8, 1, 2, 3, -7]] },
      { label: 'Every attempt failed', args: [kit.array(400, -10000, -1)] },
      { label: 'Extreme scores', args: [[10000, -10000, 10000, -1, -10000, 10000]] },
      { label: 'Large: failures scattered in the middle', args: [scattered] },
      { label: 'Large: two failures far apart', args: [farApart] },
    ];
  },
};
