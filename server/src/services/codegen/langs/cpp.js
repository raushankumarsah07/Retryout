import { usesListNode, usesTreeNode } from '../types.js';

const TYPE = {
  int: 'int',
  long: 'long long',
  bool: 'bool',
  string: 'string',
  'int[]': 'vector<int>',
  'string[]': 'vector<string>',
  'int[][]': 'vector<vector<int>>',
  ListNode: 'ListNode*',
  TreeNode: 'TreeNode*',
};

const PARAM = {
  ...TYPE,
  'int[]': 'vector<int>&',
  'string[]': 'vector<string>&',
  'int[][]': 'vector<vector<int>>&',
};

const DEFAULT_RETURN = {
  int: '0',
  long: '0',
  bool: 'false',
  string: '""',
  'int[]': '{}',
  'string[]': '{}',
  'int[][]': '{}',
  ListNode: 'nullptr',
  TreeNode: 'nullptr',
};

const READ = {
  int: '(int) ro_driver::rd()',
  long: 'ro_driver::rd()',
  bool: '(ro_driver::rd() != 0)',
  string: 'ro_driver::rdStr()',
  'int[]': 'ro_driver::rdIntArr()',
  'string[]': 'ro_driver::rdStrArr()',
  'int[][]': 'ro_driver::rdIntMat()',
  ListNode: 'ro_driver::rdList()',
  TreeNode: 'ro_driver::rdTree()',
};

const LIST_DEF = `struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};`;

const TREE_DEF = `struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};`;

const asDocComment = (title, def) =>
  ['/**', ` * ${title}`, ...def.split('\n').map((l) => ` * ${l}`), ' */'].join('\n');

export function starter(sig) {
  const parts = [];
  if (usesListNode(sig)) parts.push(asDocComment('Definition for singly-linked list.', LIST_DEF));
  if (usesTreeNode(sig)) parts.push(asDocComment('Definition for a binary tree node.', TREE_DEF));
  const params = sig.params.map((p) => `${PARAM[p.type]} ${p.name}`).join(', ');
  parts.push(
    [
      'class Solution {',
      'public:',
      `    ${TYPE[sig.returnType]} ${sig.functionName}(${params}) {`,
      '        // Write your solution here',
      `        return ${DEFAULT_RETURN[sig.returnType]};`,
      '    }',
      '};',
    ].join('\n'),
  );
  return `${parts.join('\n')}\n`;
}

function driver(sig) {
  const list = usesListNode(sig);
  const tree = usesTreeNode(sig);
  const reads = sig.params.map((p, i) => `        ${TYPE[p.type]} ro_a${i} = ${READ[p.type]};`).join('\n');
  const args = sig.params.map((_, i) => `ro_a${i}`).join(', ');
  return `namespace ro_driver {
static long long rd() {
    int c = getchar();
    while (c != '-' && (c < '0' || c > '9')) {
        if (c == EOF) { fprintf(stderr, "driver: unexpected end of input\\n"); exit(3); }
        c = getchar();
    }
    bool neg = false;
    if (c == '-') { neg = true; c = getchar(); }
    long long r = 0;
    while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = getchar(); }
    return neg ? -r : r;
}
[[maybe_unused]] static string rdStr() {
    int n = (int) rd();
    string s(n, '\\0');
    for (int i = 0; i < n; i++) s[i] = (char) rd();
    return s;
}
[[maybe_unused]] static vector<int> rdIntArr() {
    int n = (int) rd();
    vector<int> v(n);
    for (int i = 0; i < n; i++) v[i] = (int) rd();
    return v;
}
[[maybe_unused]] static vector<string> rdStrArr() {
    int n = (int) rd();
    vector<string> v(n);
    for (int i = 0; i < n; i++) v[i] = rdStr();
    return v;
}
[[maybe_unused]] static vector<vector<int>> rdIntMat() {
    int n = (int) rd();
    vector<vector<int>> m(n);
    for (int i = 0; i < n; i++) m[i] = rdIntArr();
    return m;
}
${
  list
    ? `static ListNode* rdList() {
    vector<int> v = rdIntArr();
    ListNode* head = nullptr;
    ListNode* tail = nullptr;
    for (int x : v) {
        ListNode* node = new ListNode(x);
        if (!head) head = node; else tail->next = node;
        tail = node;
    }
    return head;
}`
    : ''
}
${
  tree
    ? `static TreeNode* rdTree() {
    int n = (int) rd();
    vector<TreeNode*> nodes(n, nullptr);
    for (int i = 0; i < n; i++) if (rd() != 0) nodes[i] = new TreeNode((int) rd());
    if (n == 0 || !nodes[0]) return nullptr;
    queue<TreeNode*> q;
    q.push(nodes[0]);
    int idx = 1;
    while (!q.empty() && idx < n) {
        TreeNode* cur = q.front(); q.pop();
        cur->left = nodes[idx++];
        if (cur->left) q.push(cur->left);
        if (idx < n) { cur->right = nodes[idx++]; if (cur->right) q.push(cur->right); }
    }
    return nodes[0];
}`
    : ''
}
static string esc(const string& s) {
    string r = "\\"";
    for (unsigned char c : s) {
        switch (c) {
            case '"': r += "\\\\\\""; break;
            case '\\\\': r += "\\\\\\\\"; break;
            case '\\n': r += "\\\\n"; break;
            case '\\r': r += "\\\\r"; break;
            case '\\t': r += "\\\\t"; break;
            default:
                if (c < 0x20) { char b[8]; snprintf(b, sizeof b, "\\\\u%04x", c); r += b; }
                else r += (char) c;
        }
    }
    return r + "\\"";
}
[[maybe_unused]] static string ser(bool b) { return b ? "true" : "false"; }
template <class T, typename enable_if<is_integral<T>::value && !is_same<T, bool>::value, int>::type = 0>
static string ser(T x) { return to_string(x); }
template <class T, typename enable_if<is_floating_point<T>::value, int>::type = 0>
static string ser(T x) {
    double d = (double) x;
    if (std::isnan(d) || std::isinf(d)) return "null";
    if (d == std::floor(d) && std::fabs(d) < 9e15) return to_string((long long) d);
    char b[64];
    snprintf(b, sizeof b, "%.10g", d);
    return b;
}
[[maybe_unused]] static string ser(const string& s) { return esc(s); }
[[maybe_unused]] static string ser(const char* s) { return esc(string(s ? s : "")); }
${
  list
    ? `static string ser(ListNode* h) {
    string r = "[";
    int count = 0;
    for (; h && count < 200000; h = h->next, count++) { if (count) r += ","; r += to_string(h->val); }
    return r + "]";
}`
    : ''
}
${
  tree
    ? `static string ser(TreeNode* root) {
    if (!root) return "[]";
    vector<string> out;
    queue<TreeNode*> q;
    q.push(root);
    int seen = 0;
    while (!q.empty() && seen < 400000) {
        TreeNode* n = q.front(); q.pop(); seen++;
        if (n) { out.push_back(to_string(n->val)); q.push(n->left); q.push(n->right); }
        else out.push_back("null");
    }
    while (!out.empty() && out.back() == "null") out.pop_back();
    string r = "[";
    for (size_t i = 0; i < out.size(); i++) { if (i) r += ","; r += out[i]; }
    return r + "]";
}`
    : ''
}
template <class T>
static string ser(const vector<T>& v) {
    string r = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) r += ","; r += ser(v[i]); }
    return r + "]";
}
} // namespace ro_driver

int main() {
    long long ro_nonce = ro_driver::rd();
    int ro_total = (int) ro_driver::rd();
    for (int ro_t = 0; ro_t < ro_total; ro_t++) {
${reads}
        cout << "\\n__RO" << ro_nonce << "_S_" << ro_t << "\\n" << flush;
        auto ro_start = chrono::steady_clock::now();
        auto ro_res = Solution().${sig.functionName}(${args});
        double ro_ms = chrono::duration<double, milli>(chrono::steady_clock::now() - ro_start).count();
        char ro_buf[48];
        snprintf(ro_buf, sizeof ro_buf, "%.3f", ro_ms);
        cout << "\\n__RO" << ro_nonce << "_R_" << ro_t << "_" << ro_buf << "_" << ro_driver::ser(ro_res) << "\\n" << flush;
    }
    return 0;
}
`;
}

export function build(sig, code) {
  const prelude = ['#include <bits/stdc++.h>', 'using namespace std;'];
  if (usesListNode(sig)) prelude.push(LIST_DEF);
  if (usesTreeNode(sig)) prelude.push(TREE_DEF);
  const source = `${prelude.join('\n')}\n#line 1 "solution.cpp"\n${code}\n#line 1 "driver.cpp"\n${driver(sig)}`;
  return { source, meta: { userLines: code.split('\n').length } };
}

export function cleanError(text) {
  if (!text) return { text: '', driverFault: false };
  const out = text.replace(/(^|[\s(])(?:\/[\w./-]*\/)?main\.cpp/g, '$1prelude.cpp').trim();
  return { text: out, driverFault: /driver\.cpp:\d+/.test(out) };
}
