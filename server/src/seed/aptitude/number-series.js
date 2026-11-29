// Number Series: next term, missing term, interleaved series, wrong term, ×2 + primes.
// Each verify() searches for the rule that fits the given terms and then applies it.

function only(solutions) {
  if (solutions.length !== 1) throw new Error(`expected exactly one solution, found ${solutions.length}`);
  return solutions[0];
}

// Every rule of the form next = a × term + b (a = 1..5, b = −20..20) that fits all consecutive pairs.
function linearRules(terms) {
  const rules = [];
  for (let a = 1; a <= 5; a += 1) {
    for (let b = -20; b <= 20; b += 1) {
      if (terms.slice(1).every((t, i) => t === a * terms[i] + b)) rules.push({ a, b });
    }
  }
  return rules;
}

function primes(count) {
  const found = [];
  for (let n = 2; found.length < count; n += 1) {
    if (found.every((p) => n % p !== 0)) found.push(n);
  }
  return found;
}

export default [
  {
    question: 'Find the next term of the series:\n**6, 11, 21, 36, 56, ?**',
    type: 'numeric',
    options: [],
    correctAnswer: '81',
    explanation: [
      '1. Differences between consecutive terms: 11 − 6 = 5, 21 − 11 = 10, 36 − 21 = 15, 56 − 36 = 20.',
      '2. The differences go up by 5 each time, so the next difference is 25.',
      '3. Next term = 56 + 25 = 81.',
      '',
      '**Answer: 81**',
    ].join('\n'),
    shortcut: 'For a slowly growing series, check the differences first; if the differences themselves change by a constant, the series is built on that second difference.',
    topic: 'Number Series',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Cognizant'],
    verify() {
      const series = [6, 11, 21, 36, 56];
      const diffs = series.slice(1).map((t, i) => t - series[i]);
      const step = only([...new Set(diffs.slice(1).map((d, i) => d - diffs[i]))]);
      return series.at(-1) + diffs.at(-1) + step;
    },
  },
  {
    question: 'Find the missing term in the series:\n**5, 12, 26, ?, 110**',
    type: 'mcq',
    options: ['52', '54', '56', '58'],
    correctAnswer: '54',
    explanation: [
      '1. 5 × 2 + 2 = 12 and 12 × 2 + 2 = 26, so each term is double the previous one plus 2.',
      '2. Missing term = 26 × 2 + 2 = 54.',
      '3. Check with the next term: 54 × 2 + 2 = 110.',
      '',
      '**Answer: 54**',
    ].join('\n'),
    shortcut: "When each term is roughly double the one before, try 'multiply by 2, then add or subtract a constant', and confirm the rule with the term after the gap.",
    topic: 'Number Series',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Wipro', 'Infosys'],
    verify() {
      const known = [5, 12, 26, null, 110];
      const fills = [];
      for (let a = 1; a <= 5; a += 1) {
        for (let b = -20; b <= 20; b += 1) {
          const series = [known[0]];
          for (let i = 1; i < known.length; i += 1) series.push(a * series[i - 1] + b);
          if (series.every((t, i) => known[i] === null || known[i] === t)) fills.push(series[known.indexOf(null)]);
        }
      }
      return String(only(fills));
    },
  },
  {
    question: 'Find the next term of the series:\n**3, 4, 7, 9, 15, 16, 31, 25, ?**',
    type: 'numeric',
    options: [],
    correctAnswer: '63',
    explanation: [
      '1. The series rises and then falls (31, then 25), a sign that two series are interleaved.',
      '2. Terms in odd positions: 3, 7, 15, 31. Each is double the previous plus 1 (3 × 2 + 1 = 7, 7 × 2 + 1 = 15, 15 × 2 + 1 = 31).',
      '3. Terms in even positions: 4, 9, 16, 25, the squares of 2, 3, 4 and 5.',
      '4. The required term is the 9th, an odd position, so it is 31 × 2 + 1 = 63.',
      '',
      '**Answer: 63**',
    ].join('\n'),
    shortcut: 'When a series zig-zags or grows unevenly, split it into alternate terms; each half usually follows its own simple rule.',
    topic: 'Number Series',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Capgemini', 'Accenture'],
    verify() {
      const series = [3, 4, 7, 9, 15, 16, 31, 25];
      const oddPositions = series.filter((_, i) => i % 2 === 0);
      const evenPositions = series.filter((_, i) => i % 2 === 1);
      if (!evenPositions.every((t, i) => t === (i + 2) ** 2)) throw new Error('even-position terms are not consecutive squares');
      const { a, b } = only(linearRules(oddPositions));
      // The 9th term continues the odd-position series.
      return a * oddPositions.at(-1) + b;
    },
  },
  {
    question: 'Find the wrong term in the series:\n**3, 4, 10, 34, 136, 685**',
    type: 'mcq',
    options: ['4', '10', '34', '136'],
    correctAnswer: '34',
    explanation: [
      '1. Try the pattern ×1 + 1, ×2 + 2, ×3 + 3, and so on: 3 × 1 + 1 = 4 and 4 × 2 + 2 = 10 fit.',
      '2. 10 × 3 + 3 = 33, but the series shows 34.',
      '3. Continue from 33: 33 × 4 + 4 = 136 and 136 × 5 + 5 = 685, both of which fit.',
      '4. So every other term fits once 34 is replaced by 33.',
      '',
      '**Answer: 34**',
    ].join('\n'),
    shortcut: 'The wrong term also breaks the step after it (34 × 4 + 4 = 140, not 136), so confirm your suspect by continuing the series from the corrected value.',
    topic: 'Number Series',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['TCS', 'HCL'],
    verify() {
      const series = [3, 4, 10, 34, 136, 685];
      const step = (term, k) => term * k + k; // the k-th step: multiply by k, then add k
      const suspects = series
        .map((_, i) => i)
        .filter((i) => {
          // Assume term i is wrong: rebuild it from its neighbour, then every step must fit.
          const fixed = series.slice();
          fixed[i] = i > 0 ? step(fixed[i - 1], i) : fixed[1] - 1;
          return fixed[i] !== series[i] && fixed.slice(1).every((t, k) => t === step(fixed[k], k + 1));
        });
      return String(series[only(suspects)]);
    },
  },
  {
    question: 'Find the next term of the series:\n**1, 4, 11, 27, 61, 133, ?**',
    type: 'numeric',
    options: [],
    correctAnswer: '279',
    explanation: [
      '1. Each term is roughly double the previous one, so compute term − 2 × previous term.',
      '2. 4 − 2 × 1 = 2, 11 − 2 × 4 = 3, 27 − 2 × 11 = 5, 61 − 2 × 27 = 7, 133 − 2 × 61 = 11.',
      '3. The numbers added, 2, 3, 5, 7, 11, are consecutive primes, so the next one is 13.',
      '4. Next term = 133 × 2 + 13 = 279.',
      '',
      '**Answer: 279**',
    ].join('\n'),
    shortcut:
      "If plain differences show no pattern but each term is about twice the previous one, compute 'term − 2 × previous'; the leftovers often form primes, squares or another simple series.",
    topic: 'Number Series',
    difficulty: 'Hard',
    timeLimit: 105,
    companyTags: ['Wipro', 'Zoho'],
    verify() {
      const series = [1, 4, 11, 27, 61, 133];
      const p = primes(series.length);
      // Find the multiplier m for which term − m × previous runs through the primes 2, 3, 5, 7, ...
      const multiplier = only([1, 2, 3, 4].filter((m) => series.slice(1).every((t, i) => t - m * series[i] === p[i])));
      return multiplier * series.at(-1) + p[series.length - 1];
    },
  },
];
