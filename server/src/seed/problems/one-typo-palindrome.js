export default {
  title: 'One Typo Palindrome',
  slug: 'one-typo-palindrome',
  difficulty: 'Medium',
  topics: ['Strings'],
  companyTags: ['Microsoft', 'Flipkart', 'TCS'],
  order: 4,
  description: `
In the final round of a campus hiring drive, every shortlisted student receives a **mirror code**: a string of lowercase letters that reads the same forwards and backwards. Kunal copied his code from the projector in a hurry, and he suspects that he typed at most **one extra character**.

Given the string \`s\` that he wrote down, return:

- \`-1\` if \`s\` is already a palindrome (there is nothing to fix);
- otherwise, the **smallest index** \`i\` (0-based) such that deleting the character \`s[i]\` turns \`s\` into a palindrome;
- otherwise \`-2\`, because a single extra character cannot explain the mistake.
`,
  constraints: `
- \`1 <= s.length <= 10^5\`
- \`s\` consists of lowercase English letters only.
`,
  signature: { functionName: 'fixOneTypo', params: [{ name: 's', type: 'string' }], returnType: 'int' },
  examples: [
    {
      args: ['kayvak'],
      output: 2,
      explanation: 'Deleting index 2 gives "kavak" and deleting index 3 gives "kayak". Both are palindromes, and 2 is the smaller index.',
    },
    {
      args: ['aaabaa'],
      output: 0,
      explanation: 'Deleting any one of the first three letters gives "aabaa", a palindrome. The smallest such index is 0.',
    },
    {
      args: ['placement'],
      output: -2,
      explanation: 'It is not a palindrome, and no single deletion turns it into one.',
    },
  ],
  hints: [
    'Compare characters from both ends with two pointers. Everything outside the first mismatch already matches, so the deleted character has to repair that mismatch.',
    'If the first mismatch is at positions `l` and `r`, deleting `s[l]` works exactly when `s[l+1..r]` is a palindrome, and deleting `s[r]` works exactly when `s[l..r-1]` is one. Each check is a single linear scan.',
    'Deleting any letter of a block of equal neighbouring letters produces the same string. If deleting `s[l]` works, step left while the previous letter equals `s[l]`: the start of that block is the smallest valid index.',
  ],
  solution: `
### Approach: two pointers, then slide to the start of the block

1. Move \`l\` from the left and \`r\` from the right while \`s[l] == s[r]\`. If they meet or cross, \`s\` is a palindrome: return \`-1\`.
2. At the first mismatch, deleting anything strictly between \`l\` and \`r\` still leaves \`s[l]\` facing \`s[r]\`, so the extra letter is \`s[l]\`, \`s[r]\`, or a copy of one of them in the same block of equal letters. Check whether \`s[l+1..r]\` is a palindrome (delete \`l\`) and whether \`s[l..r-1]\` is one (delete \`r\`).
3. Prefer deleting \`l\`, the smaller index. Every letter of the block of equal letters that ends at \`l\` gives the same string, so step left while \`s[l-1] == s[l]\` and return the start of that block.
4. Otherwise, if deleting \`r\` works, return \`r\`. It is the first letter of its block: its left neighbour equals \`s[l]\` (because \`s[l..r-1]\` is a palindrome), and \`s[l]\` differs from \`s[r]\`.
5. If neither deletion works, return \`-2\`.

**Complexity:** \`O(n)\` time and \`O(1)\` extra space (the Python solution compares slices for brevity, which uses \`O(n)\` temporary space).

**Retry tip:** the common mistake is returning the mismatch position \`l\` itself. Test \`"aaba"\`: deleting index 1 works, but deleting index 0 produces the same \`"aba"\`, so the answer is \`0\`.
`,
  solutionCode: {
    cpp: `
class Solution {
    static bool isPal(const string& s, int i, int j) {
        while (i < j) {
            if (s[i++] != s[j--]) return false;
        }
        return true;
    }

public:
    int fixOneTypo(string s) {
        int l = 0, r = (int) s.size() - 1;
        while (l < r && s[l] == s[r]) l++, r--;
        if (l >= r) return -1;
        if (isPal(s, l + 1, r)) {
            // every letter in the block of equal letters ending at l gives the same string
            while (l > 0 && s[l - 1] == s[l]) l--;
            return l;
        }
        if (isPal(s, l, r - 1)) return r;
        return -2;
    }
};
`,
    java: `
class Solution {
    private static boolean isPal(String s, int i, int j) {
        while (i < j) {
            if (s.charAt(i++) != s.charAt(j--)) return false;
        }
        return true;
    }

    public int fixOneTypo(String s) {
        int l = 0, r = s.length() - 1;
        while (l < r && s.charAt(l) == s.charAt(r)) {
            l++;
            r--;
        }
        if (l >= r) return -1;
        if (isPal(s, l + 1, r)) {
            // every letter in the block of equal letters ending at l gives the same string
            while (l > 0 && s.charAt(l - 1) == s.charAt(l)) l--;
            return l;
        }
        if (isPal(s, l, r - 1)) return r;
        return -2;
    }
}
`,
    python: `
class Solution:
    def fixOneTypo(self, s: str) -> int:
        l, r = 0, len(s) - 1
        while l < r and s[l] == s[r]:
            l += 1
            r -= 1
        if l >= r:
            return -1
        drop_left = s[l + 1:r + 1]
        if drop_left == drop_left[::-1]:
            # every letter in the block of equal letters ending at l gives the same string
            while l > 0 and s[l - 1] == s[l]:
                l -= 1
            return l
        drop_right = s[l:r]
        if drop_right == drop_right[::-1]:
            return r
        return -2
`,
    javascript: `
/**
 * @param {string} s
 * @return {number}
 */
var fixOneTypo = function (s) {
  const isPal = (i, j) => {
    while (i < j) {
      if (s[i++] !== s[j--]) return false;
    }
    return true;
  };
  let l = 0;
  let r = s.length - 1;
  while (l < r && s[l] === s[r]) {
    l++;
    r--;
  }
  if (l >= r) return -1;
  if (isPal(l + 1, r)) {
    // every letter in the block of equal letters ending at l gives the same string
    while (l > 0 && s[l - 1] === s[l]) l--;
    return l;
  }
  if (isPal(l, r - 1)) return r;
  return -2;
};
`,
  },
  reference(s) {
    const isPal = (i, j) => {
      while (i < j) {
        if (s[i] !== s[j]) return false;
        i += 1;
        j -= 1;
      }
      return true;
    };
    let l = 0;
    let r = s.length - 1;
    while (l < r && s[l] === s[r]) {
      l += 1;
      r -= 1;
    }
    if (l >= r) return -1;
    if (isPal(l + 1, r)) {
      while (l > 0 && s[l - 1] === s[l]) l -= 1;
      return l;
    }
    if (isPal(l, r - 1)) return r;
    return -2;
  },
  tests(kit) {
    const palindrome = (n, alphabet) => {
      const half = kit.string(Math.floor(n / 2), alphabet);
      const mid = n % 2 ? kit.string(1, alphabet) : '';
      return half + mid + [...half].reverse().join('');
    };
    const insertAt = (s, i, c) => s.slice(0, i) + c + s.slice(i);
    // Two extra 'c' letters at positions that are not mirror images of each other.
    const twoExtra = insertAt(insertAt(palindrome(19998, 'ab'), 11000, 'c'), 9000, 'c');
    const rightExtra = insertAt(palindrome(5999, 'ab'), kit.int(3300, 5800), kit.pick('ab'));
    return [
      { label: 'Single letter', args: ['a'] },
      { label: 'Two different letters', args: ['ab'] },
      { label: 'Two equal letters', args: ['zz'] },
      { label: 'Already a palindrome', args: ['refer'] },
      { label: 'Extra letter at the very end', args: ['racecarx'] },
      { label: 'Trap: both ends fixable, take the smaller index', args: ['abca'] },
      { label: 'Trap: extra letter inside a block of equal letters', args: ['aaaabaaa'] },
      { label: 'One deletion is not enough', args: ['retryout'] },
      { label: 'Large: palindrome', args: [palindrome(4001, 'abc')] },
      { label: 'Large: extra letter in the right half', args: [rightExtra] },
      { label: 'Large: answer starts a long block', args: [`${'a'.repeat(4500)}b${'a'.repeat(4499)}`] },
      { label: 'Large: two extra letters', args: [twoExtra] },
    ];
  },
};
