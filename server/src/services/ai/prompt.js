export const RETRY_BUDDY_SYSTEM = `You are Retry Buddy, a friendly placement-prep tutor on the Retryout platform. Failure is part of learning, so be encouraging when a student fails. Give hints first, never the full solution unless the student explicitly asks. Explain concepts simply with examples. For aptitude, show shortcuts and tricks. Keep answers short.`;

const ACTION_NOTES = {
  hint: 'The student wants one hint. Give a single nudge toward the idea. Do not write the solution.',
  'why-failed':
    'The student wants to know why their latest attempt failed. Compare their approach with the failing case if one is attached. If that case is hidden, do not quote the expected output or the raw hidden input. Describe the kind of case and the likely bug.',
  explain: 'Explain the core concept in plain language with one tiny example. No full solution.',
  review: 'Review the student code. Name bugs, edge cases, and complexity. Do not paste a complete rewritten solution unless they explicitly asked for the full solution.',
  complexity: 'Explain the time and space complexity of their current approach. If there is no code, explain the usual approach for this problem.',
  next: 'Suggest what they should practice next, based on this problem and how many times they have failed. Three short bullets at most.',
  custom: 'Answer the student directly. Hints before solutions.',
};

function clip(value, max) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Turn the page context the client sent into a short block for the model. */
export function formatContext(context = {}, failure = null) {
  const lines = [];
  if (context.title) lines.push(`Problem: ${clip(context.title, 160)}`);
  if (context.kind) lines.push(`Kind: ${context.kind}`);
  if (context.topic) lines.push(`Topic: ${clip(context.topic, 80)}`);
  if (context.difficulty) lines.push(`Difficulty: ${context.difficulty}`);
  if (context.language) lines.push(`Language: ${context.language}`);
  if (context.attempts != null) lines.push(`Attempts: ${context.attempts}`);
  if (context.failedAttempts != null) lines.push(`Failed attempts: ${context.failedAttempts}`);
  if (context.lastVerdict) lines.push(`Last verdict: ${context.lastVerdict}`);
  if (context.lastResult) lines.push(`Last aptitude result: ${context.lastResult}`);
  if (context.answer) lines.push(`Student's answer: ${clip(context.answer, 120)}`);
  if (context.description) lines.push(`Description:\n${clip(context.description, 1800)}`);
  if (Array.isArray(context.options) && context.options.length) {
    lines.push(`Options:\n${context.options.map((o, i) => `${i + 1}. ${clip(o, 200)}`).join('\n')}`);
  }
  if (context.code) lines.push(`Student code:\n${clip(context.code, 5000)}`);
  if (failure) {
    lines.push(
      [
        'Latest failing test (server record):',
        `verdict: ${failure.verdict || 'unknown'}`,
        `hidden: ${failure.isHidden ? 'yes' : 'no'}`,
        failure.label ? `label: ${clip(failure.label, 80)}` : '',
        `input: ${clip(failure.input, 600)}`,
        `expected: ${clip(failure.expected, 400)}`,
        `student output: ${clip(failure.output, 400)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }
  return lines.join('\n\n');
}

export function buildSystemPrompt(context, failure) {
  const note = ACTION_NOTES[context?.action] || ACTION_NOTES.custom;
  const block = formatContext(context, failure);
  return `${RETRY_BUDDY_SYSTEM}\n\nHow to answer this turn: ${note}${block ? `\n\nWhat the student is looking at right now:\n${block}` : ''}`;
}

/** Offline tutor: a real hint, plus a clear note that no model key is configured. */
export function offlineReply({ action = 'custom', context = {}, message = '' }) {
  const title = clip(context.title, 80) || 'this one';
  const fails = Number(context.failedAttempts) || 0;
  const encouragement =
    fails >= 3
      ? `You have already tried ${title} ${fails} times. That is data, not a dead end.`
      : `Not yet is a normal step. ${title} gets clearer on the next retry.`;

  const bodies = {
    hint: `${encouragement}\n\nHint: restate the problem in one sentence, then try the smallest input by hand (empty, one item, two items). The pattern in those cases is usually the idea the code is missing. Write that pattern down before you change a line.`,
    'why-failed': `${encouragement}\n\nYour last verdict was ${context.lastVerdict || 'not a pass'}. Check three things, in order: (1) does your function return a value, or only print it? (2) does the sample's edge case (duplicates, negatives, a single element) take a different branch? (3) are you off by one on the last index? Fix the first sample before you touch anything else.`,
    explain: `Here is the idea behind ${title}, without the solution.\n\nName the input, the output, and the one rule that connects them. Then compute it for an input of size 2 and size 3. If those two agree, you have the concept. If they do not, the rule you named is not the rule the problem uses.`,
    review: context.code
      ? `${encouragement}\n\nLooking at your ${context.language || ''} code: walk each line against the first sample and write down the value of every variable after that line. The first place your notes disagree with the sample is the bug. Also check you return the answer instead of printing it, and that you do not change the input while still reading it.`
      : `Paste your code into the editor (it is sent with this chat) and ask again. I will point at the line that drifts from the sample.`,
    complexity: `Count how many times your code looks at each element.\n\n- One pass, no nested loop: usually O(n) time.\n- A loop inside a loop over the same list: usually O(n²).\n- Sorting first, then one pass: O(n log n).\n\nSpace is O(1) if you only keep a few variables, and O(n) if you build another list the size of the input. Say which of those your code does, then see if a slower pass can become a single pass with a running total or a set.`,
    next: `Practice next, in this order:\n\n- Retry ${title} tomorrow (it is already on your Retry Queue if you missed it).\n- One easier problem in the same topic, so the pattern sticks.\n- One aptitude question in your weakest topic. Failure Insights on the dashboard shows which one that is.`,
    custom: `${encouragement}\n\nYou asked: "${clip(message, 180)}"\n\nStart from a hint, not a solution: write the sample input, the sample output, and the one sentence that turns the first into the second. If you want the full solution, say "show me the full solution" and I will. Until then I will only nudge.`,
  };

  const body = bodies[action] || bodies.custom;
  return `Retry Buddy is in offline mode because no Anthropic or Gemini API key is set. Add one to server/.env when you want live answers. Meanwhile:\n\n${body}`;
}
