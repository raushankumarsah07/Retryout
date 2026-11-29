import { usesListNode, usesTreeNode } from '../types.js';

const PARAM = {
  int: 'int',
  long: 'long',
  bool: 'boolean',
  string: 'String',
  'int[]': 'int[]',
  'string[]': 'String[]',
  'int[][]': 'int[][]',
  ListNode: 'ListNode',
  TreeNode: 'TreeNode',
};

const RETURN = { ...PARAM, 'string[]': 'List<String>' };

const DEFAULT_RETURN = {
  int: '0',
  long: '0',
  bool: 'false',
  string: '""',
  'int[]': 'new int[0]',
  'string[]': 'new ArrayList<>()',
  'int[][]': 'new int[0][]',
  ListNode: 'null',
  TreeNode: 'null',
};

const READ = {
  int: 'ro_rdInt()',
  long: 'ro_rd()',
  bool: '(ro_rd() != 0)',
  string: 'ro_rdStr()',
  'int[]': 'ro_rdIntArr()',
  'string[]': 'ro_rdStrArr()',
  'int[][]': 'ro_rdIntMat()',
  ListNode: 'ro_rdList()',
  TreeNode: 'ro_rdTree()',
};

const LIST_DEF = `class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}`;

const TREE_DEF = `class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`;

const IMPORTS =
  'import java.util.*; import java.util.function.*; import java.util.stream.*; import java.io.*; import java.math.*;';

const asDocComment = (title, def) =>
  ['/**', ` * ${title}`, ...def.replace(/^class /, 'public class ').split('\n').map((l) => ` * ${l}`), ' */'].join('\n');

export function starter(sig) {
  const parts = [];
  if (usesListNode(sig)) parts.push(asDocComment('Definition for singly-linked list.', LIST_DEF));
  if (usesTreeNode(sig)) parts.push(asDocComment('Definition for a binary tree node.', TREE_DEF));
  const params = sig.params.map((p) => `${PARAM[p.type]} ${p.name}`).join(', ');
  parts.push(
    [
      'class Solution {',
      `    public ${RETURN[sig.returnType]} ${sig.functionName}(${params}) {`,
      '        // Write your solution here',
      `        return ${DEFAULT_RETURN[sig.returnType]};`,
      '    }',
      '}',
    ].join('\n'),
  );
  return `${parts.join('\n')}\n`;
}

function driver(sig) {
  const list = usesListNode(sig);
  const tree = usesTreeNode(sig);
  const nullAsEmpty = sig.returnType === 'ListNode' || sig.returnType === 'TreeNode';
  const reads = sig.params.map((p, i) => `            ${PARAM[p.type]} ro_a${i} = ${READ[p.type]};`).join('\n');
  const args = sig.params.map((_, i) => `ro_a${i}`).join(', ');
  return `${list ? LIST_DEF : ''}
${tree ? TREE_DEF : ''}
public class Main {
    private static final InputStream RO_IN = new BufferedInputStream(System.in, 1 << 16);

    private static long ro_rd() throws IOException {
        int c = RO_IN.read();
        while (c != '-' && (c < '0' || c > '9')) {
            if (c == -1) throw new EOFException("driver: unexpected end of input");
            c = RO_IN.read();
        }
        boolean neg = false;
        if (c == '-') { neg = true; c = RO_IN.read(); }
        long r = 0;
        while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = RO_IN.read(); }
        return neg ? -r : r;
    }
    private static int ro_rdInt() throws IOException { return (int) ro_rd(); }
    private static String ro_rdStr() throws IOException {
        int n = ro_rdInt();
        byte[] b = new byte[n];
        for (int i = 0; i < n; i++) b[i] = (byte) ro_rd();
        return new String(b, java.nio.charset.StandardCharsets.UTF_8);
    }
    private static int[] ro_rdIntArr() throws IOException {
        int n = ro_rdInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = ro_rdInt();
        return a;
    }
    private static String[] ro_rdStrArr() throws IOException {
        int n = ro_rdInt();
        String[] a = new String[n];
        for (int i = 0; i < n; i++) a[i] = ro_rdStr();
        return a;
    }
    private static int[][] ro_rdIntMat() throws IOException {
        int n = ro_rdInt();
        int[][] m = new int[n][];
        for (int i = 0; i < n; i++) m[i] = ro_rdIntArr();
        return m;
    }
${
  list
    ? `    private static ListNode ro_rdList() throws IOException {
        int[] v = ro_rdIntArr();
        ListNode dummy = new ListNode(0);
        ListNode cur = dummy;
        for (int x : v) { cur.next = new ListNode(x); cur = cur.next; }
        return dummy.next;
    }`
    : ''
}
${
  tree
    ? `    private static TreeNode ro_rdTree() throws IOException {
        int n = ro_rdInt();
        TreeNode[] nodes = new TreeNode[n];
        for (int i = 0; i < n; i++) if (ro_rd() != 0) nodes[i] = new TreeNode(ro_rdInt());
        if (n == 0 || nodes[0] == null) return null;
        ArrayDeque<TreeNode> q = new ArrayDeque<>();
        q.add(nodes[0]);
        int idx = 1;
        while (!q.isEmpty() && idx < n) {
            TreeNode cur = q.poll();
            cur.left = nodes[idx++];
            if (cur.left != null) q.add(cur.left);
            if (idx < n) { cur.right = nodes[idx++]; if (cur.right != null) q.add(cur.right); }
        }
        return nodes[0];
    }`
    : ''
}
    private static void ro_str(StringBuilder sb, String s) {
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\\\\""); break;
                case '\\\\': sb.append("\\\\\\\\"); break;
                case '\\n': sb.append("\\\\n"); break;
                case '\\r': sb.append("\\\\r"); break;
                case '\\t': sb.append("\\\\t"); break;
                default:
                    if (c < 0x20 || c > 0x7e) sb.append(String.format("\\\\u%04x", (int) c));
                    else sb.append(c);
            }
        }
        sb.append('"');
    }
    private static void ro_w(StringBuilder sb, Object o) {
        if (o == null) { sb.append("null"); return; }
        if (o instanceof Boolean || o instanceof Integer || o instanceof Long || o instanceof Short || o instanceof Byte) { sb.append(o); return; }
        if (o instanceof Double || o instanceof Float) {
            double d = ((Number) o).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) sb.append("null");
            else if (d == Math.rint(d) && Math.abs(d) < 9e15) sb.append((long) d);
            else sb.append(d);
            return;
        }
        if (o instanceof Character) { ro_str(sb, String.valueOf(o)); return; }
        if (o instanceof CharSequence) { ro_str(sb, o.toString()); return; }
        if (o instanceof int[]) {
            int[] a = (int[]) o;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
            return;
        }
        if (o instanceof long[]) {
            long[] a = (long[]) o;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
            return;
        }
        if (o instanceof boolean[]) {
            boolean[] a = (boolean[]) o;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
            return;
        }
        if (o instanceof char[]) { ro_str(sb, new String((char[]) o)); return; }
        if (o instanceof Object[]) {
            Object[] a = (Object[]) o;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); ro_w(sb, a[i]); }
            sb.append(']');
            return;
        }
        if (o instanceof Iterable) {
            sb.append('[');
            boolean first = true;
            for (Object e : (Iterable<?>) o) { if (!first) sb.append(','); first = false; ro_w(sb, e); }
            sb.append(']');
            return;
        }
${
  list
    ? `        if (o instanceof ListNode) {
            sb.append('[');
            int count = 0;
            for (ListNode n = (ListNode) o; n != null && count < 200000; n = n.next, count++) {
                if (count > 0) sb.append(',');
                sb.append(n.val);
            }
            sb.append(']');
            return;
        }`
    : ''
}
${
  tree
    ? `        if (o instanceof TreeNode) {
            ArrayList<String> out = new ArrayList<>();
            ArrayDeque<Object> q = new ArrayDeque<>();
            q.add(o);
            int seen = 0;
            while (!q.isEmpty() && seen < 400000) {
                Object cur = q.poll();
                seen++;
                if (cur instanceof TreeNode) {
                    TreeNode n = (TreeNode) cur;
                    out.add(String.valueOf(n.val));
                    q.add(n.left == null ? (Object) Boolean.FALSE : n.left);
                    q.add(n.right == null ? (Object) Boolean.FALSE : n.right);
                } else out.add("null");
            }
            while (!out.isEmpty() && out.get(out.size() - 1).equals("null")) out.remove(out.size() - 1);
            sb.append('[').append(String.join(",", out)).append(']');
            return;
        }`
    : ''
}
        ro_str(sb, String.valueOf(o));
    }
    private static String ro_ser(Object o) {
        if (o == null) return ${nullAsEmpty ? '"[]"' : '"null"'};
        StringBuilder sb = new StringBuilder();
        ro_w(sb, o);
        return sb.toString();
    }
    private static void ro_run() throws Exception {
        long ro_nonce = ro_rd();
        int ro_total = ro_rdInt();
        for (int ro_t = 0; ro_t < ro_total; ro_t++) {
${reads}
            System.out.print("\\n__RO" + ro_nonce + "_S_" + ro_t + "\\n");
            System.out.flush();
            long ro_start = System.nanoTime();
            Object ro_res = new Solution().${sig.functionName}(${args});
            double ro_ms = (System.nanoTime() - ro_start) / 1e6;
            System.out.print("\\n__RO" + ro_nonce + "_R_" + ro_t + "_" + String.format(Locale.ROOT, "%.3f", ro_ms) + "_" + ro_ser(ro_res) + "\\n");
            System.out.flush();
        }
    }
    public static void main(String[] args) throws Exception {
        final Throwable[] ro_err = new Throwable[1];
        Thread ro_th = new Thread(null, () -> {
            try { ro_run(); } catch (Throwable e) { ro_err[0] = e; }
        }, "solution", 1L << 26);
        ro_th.start();
        ro_th.join();
        System.out.flush();
        if (ro_err[0] != null) {
            ro_err[0].printStackTrace();
            System.err.flush();
            System.exit(1);
        }
    }
}
`;
}

export function build(sig, code) {
  const cleaned = code.replace(/\bpublic\s+((?:(?:final|abstract|strictfp)\s+)*)class\s+Solution\b/g, '$1class Solution');
  const source = `${IMPORTS} ${cleaned}\n${driver(sig)}`;
  return { source, meta: { userLines: code.split('\n').length } };
}

export function cleanError(text, meta) {
  if (!text) return { text: '', driverFault: false };
  const { userLines } = meta;
  let driverFault = false;
  let firstFrame = true;
  const out = [];
  let frames = 0;
  let hidden = 0;
  for (const line of text.split('\n')) {
    // Compiler diagnostics: "Main.java:12: error: ..."
    const diag = line.match(/^(?:.*\/)?Main\.java:(\d+):(.*)$/);
    if (diag) {
      const n = Number(diag[1]);
      if (n <= userLines) out.push(`Solution.java:${n}:${diag[2]}`);
      else {
        driverFault = true;
        out.push(`Driver.java:${diag[2]}`);
      }
      continue;
    }
    // Stack frames: "\tat Solution.f(Main.java:4)"
    if (/^\s+at\s/.test(line)) {
      const loc = line.match(/\(Main\.java:(\d+)\)/);
      const isUser = loc && Number(loc[1]) <= userLines;
      if (firstFrame && loc && !isUser) driverFault = true;
      firstFrame = false;
      if (isUser) {
        frames += 1;
        if (frames <= 12) out.push(line.replace(/\(Main\.java:/, '(Solution.java:'));
        else hidden += 1;
      }
      continue;
    }
    if (/^\s*\.\.\. \d+ more$/.test(line)) continue;
    out.push(line);
  }
  if (hidden) out.push(`\t... ${hidden} more frames`);
  return { text: out.join('\n').trim(), driverFault };
}
