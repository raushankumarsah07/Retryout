// Permutations & combinations: repeated letters, selections, circular seating, digit restrictions.
// Every verify() lists the actual arrangements or selections and counts them.

// All ordered selections of k items (k-permutations); items at different indices count as different.
function* permutations(items, k = items.length) {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = 0; i < items.length; i += 1) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest, k - 1)) yield [items[i], ...tail];
  }
}

function* combinations(items, k, start = 0) {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = start; i <= items.length - k; i += 1) {
    for (const tail of combinations(items, k - 1, i + 1)) yield [items[i], ...tail];
  }
}

// Distinct orderings of a word's letters (repeated letters give identical words, which the Set merges).
const arrangements = (word) => [...new Set(Array.from(permutations([...word]), (letters) => letters.join('')))];

export default [
  {
    question: 'In how many different ways can the letters of the word CANTEEN be arranged? (Answer as a whole number)',
    type: 'numeric',
    options: [],
    correctAnswer: '1260',
    explanation: [
      '1. CANTEEN has 7 letters: C, A, N, T, E, E, N.',
      '2. N appears twice and E appears twice; the other letters appear once.',
      '3. Arrangements = 7! ÷ (2! × 2!) = 5040 ÷ 4 = 1260.',
      '',
      '**Answer: 1260**',
    ].join('\n'),
    shortcut: "For a word with repeated letters, divide n! by the factorial of each repeated letter's count.",
    topic: 'Permutations',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Wipro'],
    verify() {
      return arrangements('CANTEEN').length;
    },
  },
  {
    question:
      'A 4-member team for an inter-college hackathon is to be chosen from 6 boys and 5 girls. In how many ways can the team be chosen if it must have exactly 2 girls?',
    type: 'mcq',
    options: ['25', '150', '300', '330'],
    correctAnswer: '150',
    explanation: [
      '1. Choose 2 girls out of 5: C(5, 2) = 10 ways.',
      '2. The other 2 members must be boys: C(6, 2) = 15 ways.',
      '3. Each choice of girls can go with each choice of boys, so total = 10 × 15 = 150.',
      '4. Adding instead of multiplying (10 + 15 = 25) and ignoring the condition (C(11, 4) = 330) are the usual mistakes.',
      '',
      '**Answer: 150**',
    ].join('\n'),
    shortcut: "'And' means multiply and 'or' means add: choose each group separately, then multiply the counts.",
    topic: 'Permutations',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Infosys', 'Capgemini'],
    verify() {
      const students = [...Array(6).fill('boy'), ...Array(5).fill('girl')];
      const teams = Array.from(combinations(students, 4)).filter((team) => team.filter((s) => s === 'girl').length === 2);
      return String(teams.length);
    },
  },
  {
    question:
      'Seven friends, including Aarav and Priya, sit around a round table in the canteen. Two seatings count as the same if one is a rotation of the other. In how many seatings are Aarav and Priya NOT next to each other?',
    type: 'mcq',
    options: ['240', '480', '720', '3600'],
    correctAnswer: '480',
    explanation: [
      '1. Total circular seatings of 7 people = (7 − 1)! = 720.',
      '2. Seatings with Aarav and Priya together: treat them as one unit, giving 6 units around the table, (6 − 1)! = 120, and the two can swap places, so 120 × 2 = 240.',
      '3. Not together = 720 − 240 = 480.',
      '4. 3600 is the answer for a straight row (7! − 2 × 6!), not a round table.',
      '',
      '**Answer: 480**',
    ].join('\n'),
    shortcut: 'Fix one person to remove rotations: with Aarav fixed, Priya can take 6 − 2 = 4 seats not next to him and the other 5 people sit in 5! ways, so 4 × 120 = 480.',
    topic: 'Permutations',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Cognizant', 'Accenture'],
    verify() {
      const friends = ['Aarav', 'Priya', 'Kabir', 'Meera', 'Rohan', 'Sneha', 'Tanvi'];
      const seatings = new Set();
      for (const seats of permutations(friends)) {
        const a = seats.indexOf('Aarav');
        const p = seats.indexOf('Priya');
        const gap = Math.abs(a - p);
        if (gap === 1 || gap === seats.length - 1) continue; // neighbours around the table
        // Rotate so that Aarav is in seat 0: rotations of the same seating become identical.
        seatings.add([...seats.slice(a), ...seats.slice(0, a)].join(','));
      }
      return String(seatings.size);
    },
  },
  {
    question:
      'How many 4-digit even numbers greater than 5000 can be formed using the digits 0, 2, 3, 5, 7 and 9, if no digit may be repeated?',
    type: 'mcq',
    options: ['72', '108', '120', '216'],
    correctAnswer: '72',
    explanation: [
      '1. For the number to exceed 5000, the thousands digit must be 5, 7 or 9: 3 choices.',
      '2. For the number to be even, the units digit must be 0 or 2: 2 choices (both are still free, since the thousands digit is odd).',
      '3. The hundreds and tens digits come from the 4 remaining digits, in order: 4 × 3 = 12 ways.',
      '4. Total = 3 × 2 × 12 = 72.',
      '',
      '**Answer: 72**',
    ].join('\n'),
    shortcut: 'Fill the restricted places first (here the first and last digits), then fill the free places with the digits that are left.',
    topic: 'Permutations',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['TCS', 'Zoho'],
    verify() {
      const numbers = Array.from(permutations([0, 2, 3, 5, 7, 9], 4))
        .filter((digits) => digits[0] !== 0)
        .map((digits) => Number(digits.join('')))
        .filter((n) => n > 5_000 && n % 2 === 0);
      return String(numbers.length);
    },
  },
  {
    question:
      'In how many ways can the letters of the word RETRYOUT be arranged so that the vowels E, O and U are always together and the two Ts are never next to each other? (Treat Y as a consonant; answer as a whole number)',
    type: 'numeric',
    options: [],
    correctAnswer: '720',
    explanation: [
      '1. RETRYOUT has 8 letters: R and T twice each, and E, Y, O, U once each.',
      '2. Vowels together: glue E, O, U into one block. The units [EOU], R, R, T, T, Y can be arranged in 6! ÷ (2! × 2!) = 180 ways, and the block itself in 3! = 6 ways, giving 180 × 6 = 1080.',
      '3. Among these, the Ts are together when TT is also glued: the units [EOU], [TT], R, R, Y give 5! ÷ 2! = 60 ways, times 3! = 6 for the vowels, i.e. 360.',
      '4. Vowels together but Ts apart = 1080 − 360 = 720.',
      '',
      '**Answer: 720**',
    ].join('\n'),
    shortcut:
      "'Never together' = total − together. Apply the other condition (vowels glued) to both counts, and divide by the factorial of every repeated letter each time.",
    topic: 'Permutations',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Infosys', 'Zoho'],
    verify() {
      const vowels = new Set(['E', 'O', 'U']);
      return arrangements('RETRYOUT').filter((word) => {
        const vowelSlots = [...word].map((letter, i) => (vowels.has(letter) ? i : -1)).filter((i) => i >= 0);
        const vowelsTogether = vowelSlots.at(-1) - vowelSlots[0] === vowelSlots.length - 1;
        return vowelsTogether && !word.includes('TT');
      }).length;
    },
  },
];
