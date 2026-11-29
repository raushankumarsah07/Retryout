// Probability: dice, coins, drawing tokens, cards and conditional probability (Bayes).
// Every verify() enumerates the equally likely outcomes and counts with exact fractions.

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function frac(n, d = 1) {
  if (d === 0) throw new Error('division by zero');
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);

// favourable/total in lowest terms, e.g. (8, 36) -> '2/9'
function fracText(favourable, total) {
  const f = frac(favourable, total);
  return `${f.n}/${f.d}`;
}

export default [
  {
    question:
      'During a board-game night in the hostel common room, Aarav rolls two fair six-sided dice. What is the probability that the two numbers shown differ by exactly 2?',
    type: 'mcq',
    options: ['1/9', '2/9', '1/6', '5/18'],
    correctAnswer: '2/9',
    explanation: [
      '1. Total outcomes = 6 × 6 = 36.',
      '2. Pairs differing by 2: (1, 3), (2, 4), (3, 5), (4, 6) and their reverses (3, 1), (4, 2), (5, 3), (6, 4), i.e. 8 outcomes.',
      '3. Probability = 8/36 = 2/9.',
      '4. Counting each pair only once (4/36 = 1/9) forgets that the two dice are different.',
      '',
      '**Answer: 2/9**',
    ].join('\n'),
    shortcut: 'With two dice, the number of ordered outcomes whose difference is d (d ≥ 1) is 2 × (6 − d); here 2 × 4 = 8 out of 36.',
    topic: 'Probability',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Cognizant'],
    verify() {
      let favourable = 0;
      let total = 0;
      for (let first = 1; first <= 6; first += 1) {
        for (let second = 1; second <= 6; second += 1) {
          total += 1;
          if (Math.abs(first - second) === 2) favourable += 1;
        }
      }
      return fracText(favourable, total);
    },
  },
  {
    question:
      'Each morning for four days, Kabir tosses a fair coin to decide what to practise: Java if it shows heads, Python if it shows tails. What is the probability that he practises Java on exactly two of the four days?',
    type: 'mcq',
    options: ['1/4', '5/16', '3/8', '1/2'],
    correctAnswer: '3/8',
    explanation: [
      '1. Each day has 2 equally likely outcomes, so four days give 2⁴ = 16 equally likely sequences.',
      '2. Sequences with exactly two heads: C(4, 2) = 6 (HHTT, HTHT, HTTH, THHT, THTH, TTHH).',
      '3. Probability = 6/16 = 3/8.',
      '4. Guessing 1/2 because two out of four is half is a trap: most sequences are not evenly split.',
      '',
      '**Answer: 3/8**',
    ].join('\n'),
    shortcut: 'P(exactly k heads in n tosses of a fair coin) = C(n, k) ÷ 2^n.',
    topic: 'Probability',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Infosys', 'Wipro'],
    verify() {
      const days = 4;
      let favourable = 0;
      let total = 0;
      for (let mask = 0; mask < 2 ** days; mask += 1) {
        total += 1;
        const javaDays = [...Array(days).keys()].filter((day) => (mask >> day) & 1).length;
        if (javaDays === 2) favourable += 1;
      }
      return fracText(favourable, total);
    },
  },
  {
    question:
      'A bag of raffle tokens at the college fest contains 5 red, 4 blue and 3 green tokens. Two tokens are drawn at random at the same time. What is the probability that they are of different colours?',
    type: 'mcq',
    options: ['19/66', '47/132', '47/72', '47/66'],
    correctAnswer: '47/66',
    explanation: [
      '1. Total ways to draw 2 tokens from 12 = C(12, 2) = 66.',
      '2. Same colour: C(5, 2) + C(4, 2) + C(3, 2) = 10 + 6 + 3 = 19 ways.',
      '3. Different colours: 66 − 19 = 47 ways (check: 5 × 4 + 5 × 3 + 4 × 3 = 20 + 15 + 12 = 47).',
      '4. Probability = 47/66.',
      '5. 47/72 would be the answer if the first token were put back before the second draw.',
      '',
      '**Answer: 47/66**',
    ].join('\n'),
    shortcut: 'Use the complement: P(different) = 1 − P(same), and the same-colour pairs are just the sum of C(count, 2) for each colour.',
    topic: 'Probability',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Accenture', 'Capgemini'],
    verify() {
      const tokens = [...Array(5).fill('red'), ...Array(4).fill('blue'), ...Array(3).fill('green')];
      let favourable = 0;
      let total = 0;
      for (let i = 0; i < tokens.length; i += 1) {
        for (let j = i + 1; j < tokens.length; j += 1) {
          total += 1;
          if (tokens[i] !== tokens[j]) favourable += 1;
        }
      }
      return fracText(favourable, total);
    },
  },
  {
    question:
      'Two cards are drawn one after the other, without replacement, from a well-shuffled standard deck of 52 playing cards. What is the probability that both cards belong to the same suit?',
    type: 'mcq',
    options: ['1/16', '1/4', '4/17', '13/51'],
    correctAnswer: '4/17',
    explanation: [
      '1. The first card can be any card; it only fixes the suit.',
      '2. 51 cards are left, and 12 of them are of that suit.',
      '3. Probability = 12/51 = 4/17.',
      '4. With replacement the answer would be 13/52 = 1/4, and 13/51 forgets that one card of the suit has already been drawn.',
      '',
      '**Answer: 4/17**',
    ].join('\n'),
    shortcut: "When the question only asks for 'the same as the first card', the first draw is free: the probability is (matching cards left) ÷ (cards left).",
    topic: 'Probability',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['TCS', 'HCL'],
    verify() {
      const deck = [];
      for (const suit of ['spades', 'hearts', 'diamonds', 'clubs']) {
        for (let rank = 1; rank <= 13; rank += 1) deck.push({ suit, rank });
      }
      let favourable = 0;
      let total = 0;
      for (let i = 0; i < deck.length; i += 1) {
        for (let j = 0; j < deck.length; j += 1) {
          if (i === j) continue; // the first card is not put back
          total += 1;
          if (deck[i].suit === deck[j].suit) favourable += 1;
        }
      }
      return fracText(favourable, total);
    },
  },
  {
    question:
      'For a campus quiz game, Box A contains 3 white and 2 black balls, and Box B contains 2 white and 4 black balls. A fair die is rolled: if it shows 1 or 2, a ball is drawn from Box A; otherwise a ball is drawn from Box B. The ball drawn is white. What is the probability that it came from Box A?',
    type: 'mcq',
    options: ['1/3', '3/5', '9/19', '10/19'],
    correctAnswer: '9/19',
    explanation: [
      '1. P(Box A) = 2/6 = 1/3 and P(Box B) = 4/6 = 2/3.',
      '2. P(Box A and white) = 1/3 × 3/5 = 1/5 = 9/45.',
      '3. P(Box B and white) = 2/3 × 2/6 = 2/9 = 10/45.',
      '4. P(white) = 9/45 + 10/45 = 19/45.',
      '5. P(Box A | white) = (9/45) ÷ (19/45) = 9/19.',
      '',
      '**Answer: 9/19**',
    ].join('\n'),
    shortcut: "Bayes' rule in practice: write the probability of every path that ends in 'white' over a common denominator; the answer is the required path's share, here 9 : 10, so 9/19.",
    topic: 'Probability',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Amazon', 'Microsoft'],
    verify() {
      const boxes = {
        A: [...Array(3).fill('white'), ...Array(2).fill('black')],
        B: [...Array(2).fill('white'), ...Array(4).fill('black')],
      };
      let white = frac(0);
      let whiteFromA = frac(0);
      for (let face = 1; face <= 6; face += 1) {
        const box = face <= 2 ? 'A' : 'B';
        for (const ball of boxes[box]) {
          const chance = mul(frac(1, 6), frac(1, boxes[box].length));
          if (ball !== 'white') continue;
          white = add(white, chance);
          if (box === 'A') whiteFromA = add(whiteFromA, chance);
        }
      }
      const answer = div(whiteFromA, white);
      return fracText(answer.n, answer.d);
    },
  },
];
