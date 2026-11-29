import { arrayToTree, TreeNode, treeToArray } from '../../services/codegen/types.js';

export default {
  title: 'Deepest Retry Path',
  slug: 'deepest-retry-path',
  difficulty: 'Easy',
  topics: ['Trees'],
  companyTags: ['Amazon', 'Microsoft', 'Zoho'],
  order: 9,
  description: `
Kabir keeps a **retry tree** of his mock interviews. The root is his very first interview, and every interview can lead to at most two follow-up retries: a left child (he retried with the same strategy) and a right child (he switched strategy). Each node stores the score he got in that round.

The rounds on the deepest level of the tree are where Kabir kept going the longest, and he wants to replay that journey. Return the values on the path that starts at the root and goes down to a node on the **deepest level** of the tree (such a node is always a leaf).

If the deepest level contains several nodes, choose the **leftmost** one: the first node you meet when reading that level from left to right. Return the values in order, from the root down to the chosen node. If the tree is empty, return \`[]\`.
`,
  constraints: `
- The number of nodes in the tree is in the range \`[0, 10^4]\`
- \`-10^4 <= Node.val <= 10^4\`
- The tree has at most \`2000\` levels
`,
  signature: { functionName: 'deepestPath', params: [{ name: 'root', type: 'TreeNode' }], returnType: 'int[]' },
  examples: [
    {
      args: [[4, 7, 9, null, 2, 6, null, null, null, 8]],
      output: [4, 9, 6, 8],
      explanation:
        'The only node on the deepest level is 8, three steps below the root. The left branch starts first, but the path to 8 goes through 9 and 6.',
    },
    {
      args: [[5, 3, 8, 1, null, null, 6]],
      output: [5, 3, 1],
      explanation: 'Both 1 and 6 are on the deepest level. Reading that level from left to right, 1 comes first.',
    },
    { args: [[]], output: [], explanation: 'An empty tree has no path, so the answer is an empty array.' },
  ],
  hints: [
    'A node on the deepest level is always a leaf, but not every leaf is on the deepest level. How can you find the deepest level first?',
    'A level-by-level traversal (BFS) reads every level from left to right, so the first node of the last level is exactly the node you want. Remember where each node came from.',
    'Store each node together with its parent while you traverse, then climb from the chosen node back to the root and reverse the values.',
  ],
  solution: `
### Approach: level-order traversal with parent links

A BFS that processes the tree one level at a time visits every level from left to right. So when the traversal ends, the first node of the last level it processed is the leftmost node on the deepest level. To rebuild the path, remember the parent of every node you visit.

1. If the tree is empty, return \`[]\`.
2. Keep every visited node in an array \`nodes\`, together with \`parent[i]\`, the index of node \`i\`'s parent (\`-1\` for the root).
3. Process the array level by level: the children of the current level, appended left child first, form the next level. Stop when a level adds no children.
4. Start at the first index of the last level and follow \`parent\` up to the root, collecting values. Reverse them.

**Complexity:** \`O(n)\` time and \`O(n)\` extra space for the node and parent arrays.

**Retry tip:** walking down greedily ("go left whenever a left child exists") ignores depth: \`[1,2,3,null,null,4]\` must return \`[1,3,4]\`, not \`[1,2]\`. With a DFS instead of BFS, update the answer only when a node is **strictly** deeper than the best so far; using \`>=\` picks the rightmost deepest node, so \`[1,2,3]\` would wrongly give \`[1,3]\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    vector<int> deepestPath(TreeNode* root) {
        if (!root) return {};
        // Every visited node, plus the index of its parent in the same array.
        vector<TreeNode*> nodes = {root};
        vector<int> parent = {-1};
        int levelStart = 0;
        while (true) {
            int levelEnd = nodes.size();
            for (int i = levelStart; i < levelEnd; i++) {
                if (nodes[i]->left) { nodes.push_back(nodes[i]->left); parent.push_back(i); }
                if (nodes[i]->right) { nodes.push_back(nodes[i]->right); parent.push_back(i); }
            }
            if ((int)nodes.size() == levelEnd) break;  // no deeper level
            levelStart = levelEnd;
        }
        // nodes[levelStart] is the leftmost node on the deepest level.
        vector<int> path;
        for (int i = levelStart; i != -1; i = parent[i]) path.push_back(nodes[i]->val);
        reverse(path.begin(), path.end());
        return path;
    }
};
`,
    java: `
class Solution {
    public int[] deepestPath(TreeNode root) {
        if (root == null) return new int[0];
        // Every visited node, plus the index of its parent in the same list.
        List<TreeNode> nodes = new ArrayList<>();
        List<Integer> parent = new ArrayList<>();
        nodes.add(root);
        parent.add(-1);
        int levelStart = 0;
        while (true) {
            int levelEnd = nodes.size();
            for (int i = levelStart; i < levelEnd; i++) {
                TreeNode node = nodes.get(i);
                if (node.left != null) { nodes.add(node.left); parent.add(i); }
                if (node.right != null) { nodes.add(node.right); parent.add(i); }
            }
            if (nodes.size() == levelEnd) break; // no deeper level
            levelStart = levelEnd;
        }
        // nodes[levelStart] is the leftmost node on the deepest level.
        int length = 0;
        for (int i = levelStart; i != -1; i = parent.get(i)) length++;
        int[] path = new int[length];
        for (int i = levelStart, k = length - 1; i != -1; i = parent.get(i), k--) {
            path[k] = nodes.get(i).val;
        }
        return path;
    }
}
`,
    python: `
class Solution:
    def deepestPath(self, root: Optional[TreeNode]) -> List[int]:
        if root is None:
            return []
        # Every visited node, plus the index of its parent in the same list.
        nodes, parent = [root], [-1]
        level_start = 0
        while True:
            level_end = len(nodes)
            for i in range(level_start, level_end):
                for child in (nodes[i].left, nodes[i].right):
                    if child is not None:
                        nodes.append(child)
                        parent.append(i)
            if len(nodes) == level_end:  # no deeper level
                break
            level_start = level_end
        # nodes[level_start] is the leftmost node on the deepest level.
        path = []
        i = level_start
        while i != -1:
            path.append(nodes[i].val)
            i = parent[i]
        return path[::-1]
`,
    javascript: `
/**
 * @param {TreeNode | null} root
 * @return {number[]}
 */
var deepestPath = function (root) {
  if (!root) return [];
  // Every visited node, plus the index of its parent in the same array.
  const nodes = [root];
  const parent = [-1];
  let levelStart = 0;
  while (true) {
    const levelEnd = nodes.length;
    for (let i = levelStart; i < levelEnd; i++) {
      for (const child of [nodes[i].left, nodes[i].right]) {
        if (child) {
          nodes.push(child);
          parent.push(i);
        }
      }
    }
    if (nodes.length === levelEnd) break; // no deeper level
    levelStart = levelEnd;
  }
  // nodes[levelStart] is the leftmost node on the deepest level.
  const path = [];
  for (let i = levelStart; i !== -1; i = parent[i]) path.push(nodes[i].val);
  return path.reverse();
};
`,
  },
  reference(rootArr) {
    const root = arrayToTree(rootArr);
    if (!root) return [];
    const nodes = [root];
    const parent = [-1];
    let levelStart = 0;
    for (;;) {
      const levelEnd = nodes.length;
      for (let i = levelStart; i < levelEnd; i += 1) {
        for (const child of [nodes[i].left, nodes[i].right]) {
          if (child) {
            nodes.push(child);
            parent.push(i);
          }
        }
      }
      if (nodes.length === levelEnd) break;
      levelStart = levelEnd;
    }
    const path = [];
    for (let i = levelStart; i !== -1; i = parent[i]) path.push(nodes[i].val);
    return path.reverse();
  },
  tests(kit) {
    const val = () => kit.int(-10000, 10000);
    // A long right-going spine where every spine node also has a left leaf.
    // The deepest level holds the last left leaf and a right leaf; the left one wins.
    const spineWithTwigs = (spine) => {
      const root = new TreeNode(val());
      let cur = root;
      for (let i = 1; i < spine; i += 1) {
        cur.left = new TreeNode(val());
        cur.right = new TreeNode(val());
        cur = cur.right;
      }
      cur.left = new TreeNode(val());
      cur.right = new TreeNode(val());
      return treeToArray(root);
    };
    return [
      { label: 'Single node', args: [[42]] },
      { label: 'Empty tree', args: [[]] },
      { label: 'Two leaves tie for deepest', args: [[1, 2, 3]] },
      { label: 'Deepest node hides on the right (trap)', args: [[1, 2, 3, null, null, 4, null, null, 5]] },
      {
        label: 'Leftmost deepest node is inside the left subtree',
        args: [[10, 20, 30, 40, 50, 60, 70, null, null, 80, null, null, null, null, 90]],
      },
      { label: 'Negative scores', args: [kit.tree(60, -10000, -1)] },
      { label: 'Left-leaning chain', args: [kit.tree(2000, -10000, 10000, 'left')] },
      { label: 'Zigzag chain', args: [kit.tree(1200, -10000, 10000, 'zigzag')] },
      { label: 'Complete tree', args: [kit.tree(3000, -10000, 10000, 'complete')] },
      { label: 'Large random tree', args: [kit.tree(4000, -10000, 10000)] },
      { label: 'Long right spine with left twigs (trap)', args: [spineWithTwigs(1000)] },
    ];
  },
};
