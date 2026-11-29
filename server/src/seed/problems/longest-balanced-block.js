export default {
  title: 'Longest Balanced Block',
  slug: 'longest-balanced-block',
  difficulty: 'Hard',
  topics: ['Stack/Queue', 'Strings'],
  companyTags: ['Google', 'Amazon', 'Flipkart'],
  order: 7,
  description: `
It is 2 a.m., Ishaan's code has failed to compile for the fifth time, and the compiler only says *mismatched brackets*. He deletes everything from the file except the brackets, which leaves a single line \`s\` made of the characters \`(\`, \`)\`, \`[\`, \`]\`, \`{\` and \`}\`. Before retrying, he wants to know how large the healthy part of his code is.

A string of brackets is **balanced** if it can be built with these rules:

- the empty string is balanced;
- if \`A\` is balanced, then \`(A)\`, \`[A]\` and \`{A}\` are balanced;
- if \`A\` and \`B\` are balanced, then their concatenation \`AB\` is balanced.

In other words, every opening bracket is closed by a later closing bracket of the **same type**, and two pairs never cross.

Return the length of the longest **contiguous** substring of \`s\` that is balanced. If no non-empty substring is balanced, return \`0\`.
`,
  constraints: `
- \`1 <= s.length <= 10^5\`
- Every character of \`s\` is one of \`(\`, \`)\`, \`[\`, \`]\`, \`{\`, \`}\`.
`,
  signature: { functionName: 'longestBalanced', params: [{ name: 's', type: 'string' }], returnType: 'int' },
  examples: [
    {
      args: ['{[()]}]{()}[]()'],
      output: 8,
      explanation:
        'The block {[()]} at the start has length 6, but the stray ] after it cannot be matched. The block {()}[]() that follows is balanced and has length 8.',
    },
    {
      args: ['{(})'],
      output: 0,
      explanation:
        'Every opening bracket has a closing bracket of its type, but the two pairs cross instead of nesting, and no shorter piece is balanced either.',
    },
    {
      args: ['(()[]'],
      output: 4,
      explanation: 'The first ( is never closed, so no balanced block can contain it. The remaining ()[] is balanced and has length 4.',
    },
  ],
  hints: [
    'A stack decides whether a whole string is balanced: push opening brackets, and every closing bracket must match the opening bracket on top. How can that check tell you where balanced blocks start and end?',
    'Push the *indices* of opening brackets instead of the characters. When a closing bracket at `i` matches the top and you pop it, the longest balanced block ending at `i` starts right after the index that is now on top of the stack.',
    'Keep a barrier index at the bottom of the stack (start with `-1`). A closing bracket that does not match (wrong type, or nothing to match) can never be inside a balanced block, so clear the stack and make its index the new barrier.',
  ],
  solution: `
### Approach: stack of indices with a barrier

Scan \`s\` from left to right and keep a stack of indices. Its bottom entry is a **barrier**: the last position that no balanced block can cross. Above it are the indices of the opening brackets that are still waiting for a partner.

1. Start with the stack \`[-1]\` (a barrier just before the string) and \`best = 0\`.
2. For an opening bracket at \`i\`, push \`i\`.
3. For a closing bracket at \`i\`, check that the stack holds more than the barrier and that the bracket at the top index is an opening bracket of the **same type**. If so, pop it. Everything between the new top and \`i\` is now fully matched, so the longest balanced block ending at \`i\` has length \`i - top\`; update \`best\`.
4. Otherwise the closing bracket can never be matched, so no balanced block contains it. Clear the stack and push \`i\` as the new barrier.
5. Return \`best\`.

Measuring from the new top, rather than from the opening bracket that was just popped, automatically joins neighbouring blocks like \`[]\` and \`{}\` in \`[]{}\`.

**Complexity:** \`O(n)\` time and \`O(n)\` extra space.

**Retry tip:** the common mistake is popping whatever opening bracket is on top without checking its type, which treats every closing bracket as a match. Test \`"[)"\`: the answer is \`0\`, not \`2\`.
`,
  solutionCode: {
    cpp: `
class Solution {
public:
    int longestBalanced(string s) {
        vector<int> st = {-1};  // the bottom entry is a barrier no block can cross
        int best = 0;
        for (int i = 0; i < (int) s.size(); i++) {
            char c = s[i];
            if (c == '(' || c == '[' || c == '{') {
                st.push_back(i);
                continue;
            }
            char open = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (st.size() > 1 && s[st.back()] == open) {
                st.pop_back();
                best = max(best, i - st.back());
            } else {
                st.assign(1, i);  // unmatched closing bracket: start again after it
            }
        }
        return best;
    }
};
`,
    java: `
class Solution {
    public int longestBalanced(String s) {
        int n = s.length();
        int[] stack = new int[n + 1];
        int top = 0;
        stack[0] = -1;  // the bottom entry is a barrier no block can cross
        int best = 0;
        for (int i = 0; i < n; i++) {
            char c = s.charAt(i);
            if (c == '(' || c == '[' || c == '{') {
                stack[++top] = i;
                continue;
            }
            char open = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (top > 0 && s.charAt(stack[top]) == open) {
                top--;
                best = Math.max(best, i - stack[top]);
            } else {
                top = 0;
                stack[0] = i;  // unmatched closing bracket: start again after it
            }
        }
        return best;
    }
}
`,
    python: `
class Solution:
    def longestBalanced(self, s: str) -> int:
        opener = {")": "(", "]": "[", "}": "{"}
        stack = [-1]  # the bottom entry is a barrier no block can cross
        best = 0
        for i, c in enumerate(s):
            if c not in opener:
                stack.append(i)
            elif len(stack) > 1 and s[stack[-1]] == opener[c]:
                stack.pop()
                best = max(best, i - stack[-1])
            else:
                stack = [i]  # unmatched closing bracket: start again after it
        return best
`,
    javascript: `
/**
 * @param {string} s
 * @return {number}
 */
var longestBalanced = function (s) {
  const opener = { ')': '(', ']': '[', '}': '{' };
  const stack = [-1]; // the bottom entry is a barrier no block can cross
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const open = opener[s[i]];
    if (open === undefined) {
      stack.push(i);
    } else if (stack.length > 1 && s[stack[stack.length - 1]] === open) {
      stack.pop();
      best = Math.max(best, i - stack[stack.length - 1]);
    } else {
      stack.length = 0;
      stack.push(i); // unmatched closing bracket: start again after it
    }
  }
  return best;
};
`,
  },
  reference(s) {
    const opener = { ')': '(', ']': '[', '}': '{' };
    const stack = [-1];
    let best = 0;
    for (let i = 0; i < s.length; i += 1) {
      const open = opener[s[i]];
      if (open === undefined) {
        stack.push(i);
      } else if (stack.length > 1 && s[stack[stack.length - 1]] === open) {
        stack.pop();
        best = Math.max(best, i - stack[stack.length - 1]);
      } else {
        stack.length = 0;
        stack.push(i);
      }
    }
    return best;
  },
  tests(kit) {
    const closerOf = { '(': ')', '[': ']', '{': '}' };
    // A random balanced string of even length len, using the given opening brackets.
    const balanced = (len, openers) => {
      const out = [];
      const open = [];
      while (out.length < len) {
        if (open.length && (open.length === len - out.length || kit.bool())) {
          out.push(closerOf[open.pop()]);
        } else {
          const c = kit.pick(openers);
          open.push(c);
          out.push(c);
        }
      }
      return out.join('');
    };

    const nest = Array.from({ length: 2500 }, (_, i) => '([{'[i % 3]);
    const deep = `}${nest.join('')}${nest.reverse().map((c) => closerOf[c]).join('')}((`;

    // Balanced pieces, mostly separated by brackets that can never be matched.
    const breakers = [')', ']', '}', '(]', '[}', '{)'];
    const pieces = [];
    for (let p = 0; p < 30; p += 1) {
      if (p > 0 && kit.bool(0.75)) pieces.push(kit.pick(breakers));
      pieces.push(balanced(2 * kit.int(10, 300), '([{'));
    }

    // A long balanced string with a single closing bracket of the wrong type.
    const swapped = [...balanced(20000, '([')];
    let k = kit.int(7000, 13000);
    while (swapped[k] !== ')' && swapped[k] !== ']') k += 1;
    swapped[k] = swapped[k] === ')' ? ']' : ')';

    return [
      { label: 'Single bracket', args: ['('] },
      { label: 'One matching pair', args: ['{}'] },
      { label: 'Trap: bracket types must match', args: ['[)'] },
      { label: 'Trap: crossing pairs', args: ['[{]}'] },
      { label: 'Unmatched opening brackets split the blocks', args: ['{[]{()'] },
      { label: 'Only closing brackets', args: ['}])'] },
      { label: 'Trap: neighbouring blocks join up', args: [')[](){}{[]}('] },
      { label: 'Random short string', args: [kit.string(60, '()[]{}')] },
      { label: 'Random medium string', args: [kit.string(2000, '()[]{}')] },
      { label: 'Deep nesting', args: [deep] },
      { label: 'Large: balanced pieces between broken brackets', args: [pieces.join('')] },
      { label: 'Large: one closing bracket of the wrong type', args: [swapped.join('')] },
    ];
  },
};
