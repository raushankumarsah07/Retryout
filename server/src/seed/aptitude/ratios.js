// Ratios: dividing in a ratio, ages, partnership, mixtures and alligation, repeated replacement.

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

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function frac(n, d = 1) {
  if (d === 0) throw new Error('division by zero');
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);

// Two quantities as a ratio in lowest whole-number terms, e.g. 512/25 and 738/25 -> '256 : 369'.
function ratioText(a, b) {
  const r = div(a, b);
  return `${r.n} : ${r.d}`;
}

export default [
  {
    question: 'A hackathon prize of ₹2,700 is shared among Aarav, Priya and Kabir in the ratio 2 : 3 : 4. How much more does Kabir get than Aarav?',
    type: 'mcq',
    options: ['₹300', '₹600', '₹900', '₹1,200'],
    correctAnswer: '₹600',
    explanation: [
      '1. Total parts = 2 + 3 + 4 = 9, so one part = 2,700 ÷ 9 = ₹300.',
      '2. Aarav gets 2 × 300 = ₹600 and Kabir gets 4 × 300 = ₹1,200.',
      '3. Difference = 1,200 − 600 = ₹600.',
      '',
      '**Answer: ₹600**',
    ].join('\n'),
    shortcut: 'Difference of two shares = (difference of their ratio terms) × (one part) = (4 − 2) × 2,700/9.',
    topic: 'Ratios',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Infosys'],
    verify() {
      const parts = [2, 3, 4];
      const unit = only(range(1, 2_700).filter((u) => parts.reduce((sum, p) => sum + p * u, 0) === 2_700));
      const [aarav, , kabir] = parts.map((p) => p * unit);
      return inr(kabir - aarav);
    },
  },
  {
    question:
      "The ratio of Professor Rao's age to Meera's age is 5 : 2. Ten years from now, the ratio will be 2 : 1. What is Meera's present age? (Answer in years)",
    type: 'numeric',
    options: [],
    correctAnswer: '20',
    explanation: [
      "1. Let Professor Rao's present age be 5x and Meera's be 2x.",
      '2. In 10 years: (5x + 10) ÷ (2x + 10) = 2, so 5x + 10 = 4x + 20 and x = 10.',
      "3. Meera's present age = 2 × 10 = 20 years.",
      '4. Check: Professor Rao is 50 now; in 10 years the ages are 60 and 30, a ratio of 2 : 1.',
      '',
      '**Answer: 20**',
    ].join('\n'),
    shortcut:
      'The age difference never changes: write 2 : 1 as 6 : 3 so that both ratios have a difference of 3 parts. Professor Rao goes from 5 to 6 parts, so 1 part = 10 years and Meera is 2 × 10 = 20.',
    topic: 'Ratios',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Wipro', 'Cognizant'],
    verify() {
      const ages = [];
      for (let meera = 1; meera <= 100; meera += 1) {
        for (let rao = 1; rao <= 150; rao += 1) {
          if (rao * 2 === meera * 5 && rao + 10 === 2 * (meera + 10)) ages.push(meera);
        }
      }
      return only(ages);
    },
  },
  {
    question:
      "Aarav and Kabir run a food truck near campus. Aarav invests ₹60,000 on 1 January and withdraws ₹30,000 of it on 1 May. Kabir joins on 1 April with ₹40,000. The profit for the year (January to December) is ₹42,000, shared in the ratio of their investments and the time for which they were invested. What is Kabir's share?",
    type: 'mcq',
    options: ['₹14,000', '₹16,800', '₹18,000', '₹21,000'],
    correctAnswer: '₹18,000',
    explanation: [
      '1. Profit is shared in the ratio of capital × months.',
      '2. Aarav: ₹60,000 for January–April (4 months) and ₹30,000 for May–December (8 months): 60,000 × 4 + 30,000 × 8 = 2,40,000 + 2,40,000 = 4,80,000.',
      '3. Kabir: ₹40,000 for April–December (9 months): 40,000 × 9 = 3,60,000.',
      '4. Ratio = 4,80,000 : 3,60,000 = 4 : 3.',
      "5. Kabir's share = 3/7 × 42,000 = ₹18,000 (Aarav gets ₹24,000).",
      '6. Ignoring the withdrawal (60,000 × 12 : 40,000 × 9 = 2 : 1) gives ₹14,000, and ignoring time (60 : 40) gives ₹16,800.',
      '',
      '**Answer: ₹18,000**',
    ].join('\n'),
    shortcut: 'Use capital × months for each partner and drop common zeros early: 60 × 4 + 30 × 8 = 480 against 40 × 9 = 360, i.e. 4 : 3.',
    topic: 'Ratios',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['Accenture', 'Capgemini'],
    verify() {
      let aarav = 0;
      let kabir = 0;
      for (let month = 1; month <= 12; month += 1) {
        aarav += month < 5 ? 60_000 : 60_000 - 30_000;
        kabir += month >= 4 ? 40_000 : 0;
      }
      return inr((42_000 * kabir) / (aarav + kabir));
    },
  },
  {
    question:
      'A college canteen blends two varieties of tea costing ₹320 per kg and ₹440 per kg. It sells the blend at ₹420 per kg and makes a profit of 20%. If it uses 24 kg of the cheaper tea, how many kg of the costlier tea does it use? (Answer in kg)',
    type: 'numeric',
    options: [],
    correctAnswer: '8',
    explanation: [
      '1. Cost price of the blend = 420 ÷ 1.2 = ₹350 per kg.',
      '2. Alligation: cheaper : costlier = (440 − 350) : (350 − 320) = 90 : 30 = 3 : 1.',
      '3. 24 kg of the cheaper tea is 3 parts, so 1 part = 8 kg of the costlier tea.',
      '4. Check: 24 × 320 + 8 × 440 = 7,680 + 3,520 = 11,200 = 32 × 350.',
      '',
      '**Answer: 8**',
    ].join('\n'),
    shortcut:
      'Alligate on the cost price, never the selling price: find the mean cost (₹420 ÷ 1.2 = ₹350) and then cheaper : dearer = (dearer − mean) : (mean − cheaper).',
    topic: 'Ratios',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['HCL', 'TCS'],
    verify() {
      const blendCost = (420 * 100) / (100 + 20);
      const costlierKg = range(1, 1_000)
        .map((k) => k / 2)
        .filter((kg) => 24 * 320 + kg * 440 === blendCost * (24 + kg));
      return only(costlierKg);
    },
  },
  {
    question:
      'A 50-litre can of hand sanitiser contains 80% alcohol and the rest water. 10 litres of the mixture is drawn off and replaced with 10 litres of water. This is done three times in all. What is the ratio of alcohol to water in the can at the end?',
    type: 'mcq',
    options: ['1 : 4', '8 : 17', '64 : 61', '256 : 369'],
    correctAnswer: '256 : 369',
    explanation: [
      '1. At the start the can holds 40 litres of alcohol and 10 litres of water.',
      '2. Each draw removes 10/50 = 1/5 of whatever is in the can, and only water is added back, so the alcohol is multiplied by 4/5 each time.',
      '3. Alcohol after three rounds = 40 × (4/5)³ = 40 × 64/125 = 20.48 litres.',
      '4. Water = 50 − 20.48 = 29.52 litres.',
      '5. Ratio = 20.48 : 29.52 = 2048 : 2952 = 256 : 369 (dividing both by 8).',
      '6. Removing a fixed 8 litres of alcohol each round gives 16 : 34 = 8 : 17, which ignores that later draws contain less alcohol; 64 : 61 is the answer for a can that started as pure alcohol.',
      '',
      '**Answer: 256 : 369**',
    ].join('\n'),
    shortcut:
      'After n replacements of x litres from a V-litre container, the original liquid left = starting amount × (1 − x/V)^n, and everything else is water.',
    topic: 'Ratios',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Cognizant', 'Zoho'],
    verify() {
      const canLitres = 50;
      let alcohol = frac(canLitres * 80, 100);
      let water = sub(frac(canLitres), alcohol);
      for (let round = 0; round < 3; round += 1) {
        const share = frac(10, canLitres); // part of the can drawn off
        alcohol = sub(alcohol, mul(alcohol, share));
        water = add(sub(water, mul(water, share)), frac(10));
      }
      return ratioText(alcohol, water);
    },
  },
];
