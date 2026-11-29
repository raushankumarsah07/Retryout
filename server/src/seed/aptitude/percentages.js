// Percentages: successive change, weighted marks, votes, depreciation and budgeting.

const range = (from, to, step = 1) => Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);

function only(solutions) {
  if (solutions.length !== 1) throw new Error(`expected exactly one solution, found ${solutions.length}`);
  return solutions[0];
}

// 4050000 -> '₹40,50,000' (Indian digit grouping)
function inr(amount) {
  if (!Number.isInteger(amount)) throw new Error(`expected whole rupees, got ${amount}`);
  const digits = String(Math.abs(amount));
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  return `${amount < 0 ? '-' : ''}₹${head ? `${head.replace(/\B(?=(\d{2})+$)/g, ',')},${tail}` : tail}`;
}

export default [
  {
    question:
      'The monthly fee of a hostel mess was raised by 25% in June. After students complained, it was cut by 12% in December. Overall, how has the fee changed compared with what it was before June?',
    type: 'mcq',
    options: ['13% increase', '10% increase', '16% increase', '10% decrease'],
    correctAnswer: '10% increase',
    explanation: [
      '1. Take the fee before June as ₹100.',
      '2. After the 25% rise: 100 × 1.25 = ₹125.',
      '3. After the 12% cut: 125 × 0.88 = ₹110.',
      '4. Change = 110 − 100 = ₹10 on every ₹100, i.e. a 10% increase.',
      '5. Simply adding the changes (25 − 12 = 13%) is wrong because the cut applies to the already-raised fee.',
      '',
      '**Answer: 10% increase**',
    ].join('\n'),
    shortcut: 'Successive changes of a% and b% give a net change of a + b + ab/100 percent: 25 − 12 + (25 × −12)/100 = 13 − 3 = 10%.',
    topic: 'Percentages',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Infosys'],
    verify() {
      const before = 10_000;
      const after = (((before * (100 + 25)) / 100) * (100 - 12)) / 100;
      const change = ((after - before) * 100) / before;
      return `${Math.abs(change)}% ${change >= 0 ? 'increase' : 'decrease'}`;
    },
  },
  {
    question:
      'A placement mock test has 20 quantitative and 30 verbal questions. Meera answers 75% of the quantitative questions and 60% of the verbal questions correctly. What percentage of all the questions did she answer correctly? (Answer as a number, without the % sign)',
    type: 'numeric',
    options: [],
    correctAnswer: '66',
    explanation: [
      '1. Quantitative questions answered correctly = 75% of 20 = 15.',
      '2. Verbal questions answered correctly = 60% of 30 = 18.',
      '3. Total correct = 15 + 18 = 33 out of 20 + 30 = 50 questions.',
      '4. Percentage = 33 ÷ 50 × 100 = 66%.',
      '5. The plain average (75 + 60) ÷ 2 = 67.5% is wrong because the two sections have different numbers of questions.',
      '',
      '**Answer: 66**',
    ].join('\n'),
    shortcut: 'Percentages of groups of different sizes combine as a weighted average: (20 × 75 + 30 × 60) ÷ 50 = 66, never as a plain average.',
    topic: 'Percentages',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Wipro'],
    verify() {
      const sections = [
        { questions: 20, percentCorrect: 75 },
        { questions: 30, percentCorrect: 60 },
      ];
      const correct = sections.reduce((sum, s) => sum + (s.questions * s.percentCorrect) / 100, 0);
      const total = sections.reduce((sum, s) => sum + s.questions, 0);
      return (correct * 100) / total;
    },
  },
  {
    question:
      'In a student-council election between two candidates, 8% of the enrolled voters did not vote and 100 of the votes cast were declared invalid. Kabir received 55% of the valid votes and won by 220 votes. How many voters were enrolled?',
    type: 'mcq',
    options: ['2200', '2300', '2484', '2500'],
    correctAnswer: '2500',
    explanation: [
      '1. With two candidates, Kabir gets 55% and his rival 45% of the valid votes, so the winning margin is 55 − 45 = 10% of the valid votes.',
      '2. 10% of the valid votes = 220, so valid votes = 220 ÷ 0.10 = 2,200.',
      '3. Votes cast = valid + invalid = 2,200 + 100 = 2,300.',
      '4. Votes cast are 100 − 8 = 92% of the enrolled voters, so enrolled voters = 2,300 ÷ 0.92 = 2,500.',
      '5. Check: 8% of 2,500 = 200 did not vote, 2,300 voted, 2,200 votes were valid, Kabir got 1,210 and his rival 990, a margin of 220.',
      '',
      '**Answer: 2500**',
    ].join('\n'),
    shortcut:
      "In a two-way contest the winning margin is (winner's % − loser's %) of the valid votes. Then work backwards stage by stage, dividing by 0.92 for the turnout (adding 8% to the votes cast gives the wrong 2,484).",
    topic: 'Percentages',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['Cognizant', 'Accenture'],
    verify() {
      const enrolled = range(1, 20_000).filter((voters) => {
        if ((voters * 8) % 100 !== 0) return false; // whole number of people stayed away
        const cast = voters - (voters * 8) / 100;
        const valid = cast - 100;
        if (valid <= 0 || (valid * 55) % 100 !== 0) return false;
        const kabir = (valid * 55) / 100;
        return kabir - (valid - kabir) === 220;
      });
      return String(only(enrolled));
    },
  },
  {
    question:
      "A coaching institute buys a projector for ₹62,500. Its value falls by 20% in the first year, and by 10% of the previous year's value in each of the next two years. What is the projector worth at the end of 3 years?",
    type: 'mcq',
    options: ['₹37,500', '₹40,500', '₹45,000', '₹32,000'],
    correctAnswer: '₹40,500',
    explanation: [
      '1. After year 1: 62,500 × 0.80 = ₹50,000.',
      '2. After year 2: 50,000 × 0.90 = ₹45,000.',
      '3. After year 3: 45,000 × 0.90 = ₹40,500.',
      '4. Subtracting 20% + 10% + 10% = 40% of the original price (₹37,500) is wrong, because each fall is taken on the already reduced value.',
      '',
      '**Answer: ₹40,500**',
    ].join('\n'),
    shortcut: 'Depreciation compounds like interest in reverse: multiply by (1 − r/100) for every year, here 62,500 × 0.8 × 0.9 × 0.9 = 62,500 × 0.648.',
    topic: 'Percentages',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Capgemini', 'HCL'],
    verify() {
      let value = 62_500;
      for (const ratePercent of [20, 10, 10]) value = (value * (100 - ratePercent)) / 100;
      return inr(value);
    },
  },
  {
    question:
      'Meera spends her monthly internship stipend as follows: 30% on rent, 25% of the remainder on food, and 40% of what is then left on travel and books. She saves the rest, which comes to ₹6,300.\nNext month her stipend rises by 20%. Her rent stays at the same rupee amount, and she keeps the same percentages for food and for travel and books. How much more does she save per month now? (Answer in ₹ as a whole number)',
    type: 'numeric',
    options: [],
    correctAnswer: '1800',
    explanation: [
      '1. Let the stipend be S. After rent 70% of S is left, after food 75% of that, and after travel and books 60% of that.',
      '2. Savings = S × 0.70 × 0.75 × 0.60 = 0.315 S = ₹6,300, so S = 6,300 ÷ 0.315 = ₹20,000.',
      '3. Rent = 30% of 20,000 = ₹6,000, and this amount stays fixed.',
      '4. New stipend = 20,000 × 1.20 = ₹24,000. After rent: 24,000 − 6,000 = ₹18,000.',
      '5. After food: 18,000 × 0.75 = ₹13,500. After travel and books: 13,500 × 0.60 = ₹8,100 saved.',
      '6. Increase in savings = 8,100 − 6,300 = ₹1,800 (not 20% of 6,300 = ₹1,260, because the rent did not grow).',
      '',
      '**Answer: 1800**',
    ].join('\n'),
    shortcut:
      "For chains of 'x% of the remainder', multiply the fractions left over (0.7 × 0.75 × 0.6) instead of tracking each expense; when one expense is fixed in rupees, subtract it first and then apply the rest of the chain.",
    topic: 'Percentages',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Accenture', 'Zoho'],
    verify() {
      const savingsFor = (stipend, rent) => {
        const afterFood = ((stipend - rent) * (100 - 25)) / 100;
        return (afterFood * (100 - 40)) / 100;
      };
      const stipend = only(range(100, 200_000, 100).filter((s) => savingsFor(s, (s * 30) / 100) === 6_300));
      const rent = (stipend * 30) / 100;
      return savingsFor((stipend * 120) / 100, rent) - 6_300;
    },
  },
];
