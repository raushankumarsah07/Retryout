import { arrayToTree, TreeNode, treeToArray } from '../../services/codegen/types.js';

export default {
  title: 'Level Score Spread',
  slug: 'level-score-spread',
  difficulty: 'Medium',
  topics: ['Trees'],
  companyTags: ['Amazon', 'Flipkart', 'Cognizant'],
  order: 10,
  description: `
The placement cell runs a **mentor tree**: every senior mentors at most two juniors, and each student's node stores how much their score changed since the previous mock test. The change is negative when the score dropped.

Students on the same level of the tree meet in the same weekly session, and the cell wants to know how uneven each session is. The **spread** of a level is the largest value on that level minus the smallest value on that level, so a level with a single student has spread \`0\`.

Given the \`root\` of the mentor tree, return an array with the spread of every level, ordered from the root's level down to the deepest level. If the tree is empty, return \`[]\`.
`,
  constraints: `
- The number of nodes in the tree is in the range \`[0, 10^4]\`
- \`-10^5 <= Node.val <= 10^5\`
- The tree has at most \`2000\` levels
`,
  signature: { functionName: 'levelSpread', params: [{ name: 'root', type: 'TreeNode' }], returnType: 'int[]' },
  examples: [
    {
      args: [[3, -2, 8, 5, null, -7, 1]],
      output: [0, 10, 12],
      explanation: 'The levels are [3], [-2, 8] and [5, -7, 1], so the spreads are 3 - 3 = 0, 8 - (-2) = 10 and 5 - (-7) = 12.',
    },
    {
      args: [[-4, -9, -1, null, -6]],
      output: [0, 8, 0],
      explanation: 'Every value is negative. The middle level is [-9, -1], whose spread is -1 - (-9) = 8.',
    },
    { args: [[]], output: [], explanation: 'An empty tree has no levels.' },
  ],
  hints: [
    'Process the tree one level at a time. In a queue, how can you tell where one level ends and the next one begins?',
    'Before handling a level, read the current queue size: exactly that many nodes belong to the level. Pop them all and push their children.',
    'Start the level\'s maximum and minimum from the first value on that level (or from -infinity and +infinity), never from 0: a whole level can be negative or positive.',
  ],
  solution: `
### Approach: breadth-first search, one level at a time

1. If the tree is empty, return \`[]\`.
2. Put the root in a queue. While the queue is not empty, the nodes currently in it form exactly one level.
3. Pop all of them, tracking the level's largest value \`hi\` and smallest value \`lo\` (both start at the first node's value), and push their children for the next round.
4. Append \`hi - lo\` to the answer.

Each node is pushed and popped once, and the answer has one entry per level.

**Complexity:** \`O(n)\` time and \`O(w)\` extra space, where \`w\` is the widest level.

**Retry tip:** don't start \`hi\` or \`lo\` at \`0\`. If \`hi\` starts at 0, the all-negative tree \`[-4,-9,-1]\` gives \`[4,9]\` instead of \`[0,8]\`; starting \`lo\` at 0 breaks all-positive levels the same way.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<int> levelSpread(TreeNode* root) {
        vector<int> spreads;
        if (!root) return spreads;
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            int size = q.size();  // exactly the nodes of the current level
            int hi = q.front()->val, lo = hi;
            for (int i = 0; i < size; i++) {
                TreeNode* node = q.front();
                q.pop();
                hi = max(hi, node->val);
                lo = min(lo, node->val);
                if (node->left) q.push(node->left);
                if (node->right) q.push(node->right);
            }
            spreads.push_back(hi - lo);
        }
        return spreads;
    }
};
`,
    java: `
class Solution {
    public int[] levelSpread(TreeNode root) {
        List<Integer> spreads = new ArrayList<>();
        ArrayDeque<TreeNode> q = new ArrayDeque<>();
        if (root != null) q.add(root);
        while (!q.isEmpty()) {
            int size = q.size(); // exactly the nodes of the current level
            int hi = q.peek().val, lo = hi;
            for (int i = 0; i < size; i++) {
                TreeNode node = q.poll();
                hi = Math.max(hi, node.val);
                lo = Math.min(lo, node.val);
                if (node.left != null) q.add(node.left);
                if (node.right != null) q.add(node.right);
            }
            spreads.add(hi - lo);
        }
        int[] out = new int[spreads.size()];
        for (int i = 0; i < out.length; i++) out[i] = spreads.get(i);
        return out;
    }
}
`,
    python: `
class Solution:
    def levelSpread(self, root: Optional[TreeNode]) -> List[int]:
        spreads = []
        level = [root] if root else []
        while level:
            values = [node.val for node in level]
            spreads.append(max(values) - min(values))
            # The children of this level, left to right, form the next level.
            level = [child for node in level for child in (node.left, node.right) if child]
        return spreads
`,
    javascript: `
/**
 * @param {TreeNode | null} root
 * @return {number[]}
 */
var levelSpread = function (root) {
  const spreads = [];
  let level = root ? [root] : [];
  while (level.length > 0) {
    let hi = level[0].val;
    let lo = hi;
    const next = [];
    for (const node of level) {
      hi = Math.max(hi, node.val);
      lo = Math.min(lo, node.val);
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    spreads.push(hi - lo);
    level = next;
  }
  return spreads;
};
`,
  },
  reference(rootArr) {
    const root = arrayToTree(rootArr);
    const spreads = [];
    let level = root ? [root] : [];
    while (level.length > 0) {
      let hi = level[0].val;
      let lo = hi;
      const next = [];
      for (const node of level) {
        hi = Math.max(hi, node.val);
        lo = Math.min(lo, node.val);
        if (node.left) next.push(node.left);
        if (node.right) next.push(node.right);
      }
      spreads.push(hi - lo);
      level = next;
    }
    return spreads;
  },
  tests(kit) {
    const LIMIT = 100000;
    // A long spine that turns left or right at random, with one extra leaf on the
    // other side at every level: deep (slow for one-pass-per-level ideas) and never trivial.
    const spineWithLeaves = (levels) => {
      const val = () => kit.int(-LIMIT, LIMIT);
      const root = new TreeNode(val());
      let cur = root;
      for (let i = 1; i < levels; i += 1) {
        const spine = new TreeNode(val());
        const leaf = new TreeNode(val());
        if (kit.bool()) [cur.left, cur.right] = [spine, leaf];
        else [cur.left, cur.right] = [leaf, spine];
        cur = spine;
      }
      return treeToArray(root);
    };
    const extremes = kit.tree(63, 0, 0, 'complete').map(() => kit.pick([-LIMIT, LIMIT]));
    return [
      { label: 'Empty tree', args: [[]] },
      { label: 'Single node', args: [[-7]] },
      { label: 'Every value negative (trap)', args: [kit.tree(31, -LIMIT, -1, 'complete')] },
      { label: 'Every value positive (trap)', args: [kit.tree(40, 1, LIMIT)] },
      { label: 'All values equal', args: [kit.tree(300, 77, 77)] },
      { label: 'Extreme values', args: [extremes] },
      { label: 'Left-leaning chain', args: [kit.tree(1500, -LIMIT, LIMIT, 'left')] },
      { label: 'Complete tree', args: [kit.tree(2047, -LIMIT, LIMIT, 'complete')] },
      { label: 'Large random tree', args: [kit.tree(3500, -LIMIT, LIMIT)] },
      { label: 'Deep spine with a leaf on every level', args: [spineWithLeaves(1500)] },
    ];
  },
};
