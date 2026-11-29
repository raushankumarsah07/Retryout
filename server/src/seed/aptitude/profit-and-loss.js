// Profit & Loss: cost and selling price, marked price with discount, successive discounts,
// false weights and a mixed-pricing stall.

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
      'Kabir buys a second-hand cycle for ₹3,200, spends ₹300 on repairs and sells it to a junior in his hostel for ₹4,375. What is his profit percentage? (Answer as a number, without the % sign)',
    type: 'numeric',
    options: [],
    correctAnswer: '25',
    explanation: [
      '1. Total cost price = purchase price + repairs = 3,200 + 300 = ₹3,500.',
      '2. Profit = 4,375 − 3,500 = ₹875.',
      '3. Profit % = 875 ÷ 3,500 × 100 = 25%.',
      '4. Leaving out the repairs (1,175 ÷ 3,200) would overstate the profit.',
      '',
      '**Answer: 25**',
    ].join('\n'),
    shortcut: 'Overheads such as repairs or transport are part of the cost price, and profit % is always calculated on the cost price.',
    topic: 'Profit & Loss',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Wipro'],
    verify() {
      const cost = 3_200 + 300;
      return ((4_375 - cost) * 100) / cost;
    },
  },
  {
    question:
      'A stationery shop near campus marks a scientific calculator at ₹1,500 and sells it at a 12% discount. Even after the discount, the shop makes a 10% profit. What is the cost price of the calculator?',
    type: 'mcq',
    options: ['₹1,188', '₹1,200', '₹1,320', '₹1,170'],
    correctAnswer: '₹1,200',
    explanation: [
      '1. Selling price = 1,500 × (1 − 0.12) = 1,500 × 0.88 = ₹1,320.',
      '2. A 10% profit means SP = 1.1 × CP.',
      '3. CP = 1,320 ÷ 1.1 = ₹1,200.',
      '4. Taking 10% off the selling price (1,320 × 0.9 = ₹1,188) is a trap: profit is a percentage of the cost price, not of the selling price.',
      '',
      '**Answer: ₹1,200**',
    ].join('\n'),
    shortcut: 'Link all three prices in one line: MP × (1 − d/100) = CP × (1 + p/100), so CP = 1,500 × 0.88 ÷ 1.1.',
    topic: 'Profit & Loss',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Infosys', 'Cognizant'],
    verify() {
      const sellingPrice = (1_500 * (100 - 12)) / 100;
      return inr((sellingPrice * 100) / (100 + 10));
    },
  },
  {
    question:
      'During a festive sale, an online store gives successive discounts of 15% and 10% on a smartwatch, and Priya pays ₹2,754 for it. What was the marked price of the smartwatch?',
    type: 'mcq',
    options: ['₹3,060', '₹3,240', '₹3,600', '₹3,672'],
    correctAnswer: '₹3,600',
    explanation: [
      '1. Successive discounts multiply: price paid = MP × 0.85 × 0.90 = MP × 0.765.',
      '2. MP × 0.765 = 2,754, so MP = 2,754 ÷ 0.765 = ₹3,600.',
      '3. Check: 3,600 × 0.85 = 3,060 and 3,060 × 0.90 = ₹2,754.',
      '4. Treating the offer as a flat 25% off gives 2,754 ÷ 0.75 = ₹3,672, and undoing only one of the discounts gives ₹3,060 or ₹3,240; all three are wrong.',
      '',
      '**Answer: ₹3,600**',
    ].join('\n'),
    shortcut: 'Successive discounts of a% and b% equal a single discount of a + b − ab/100 percent (here 15 + 10 − 1.5 = 23.5%), so MP = price paid ÷ 0.765.',
    topic: 'Profit & Loss',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Flipkart', 'Capgemini'],
    verify() {
      // Every marked price in whole rupees: MP × 0.85 × 0.90 must equal 2,754 exactly.
      const markedPrice = only(range(1, 20_000).filter((mp) => mp * (100 - 15) * (100 - 10) === 2_754 * 100 * 100));
      return inr(markedPrice);
    },
  },
  {
    question:
      "A vegetable vendor's scale has been tampered with so that it shows 1 kg when only 800 g is placed on it. To attract hostel cooks, he advertises '10% below cost price' and charges for the weight shown on the scale. What is his actual profit or loss percentage?",
    type: 'mcq',
    options: ['10% profit', '8% profit', '12.5% profit', '15% profit'],
    correctAnswer: '12.5% profit',
    explanation: [
      '1. Let his cost price be ₹1,000 per kg, i.e. ₹1 per gram.',
      '2. For every 1 kg shown on the scale he hands over only 800 g, which costs him ₹800.',
      '3. He charges 10% below the cost of 1 kg: 1,000 × 0.90 = ₹900.',
      '4. Profit = 900 − 800 = ₹100 on a cost of ₹800, i.e. 100 ÷ 800 × 100 = 12.5% profit.',
      '',
      '**Answer: 12.5% profit**',
    ].join('\n'),
    shortcut:
      'With a false weight, compare the money received with the cost of the goods actually handed over: 0.9 × 1000/800 = 1.125, i.e. a 12.5% profit. Never just add or subtract the two percentages.',
    topic: 'Profit & Loss',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['TCS', 'HCL'],
    verify() {
      const costPerGram = 1;
      const gramsShown = 1_000;
      const gramsGiven = 800;
      const received = (gramsShown * costPerGram * (100 - 10)) / 100;
      const cost = gramsGiven * costPerGram;
      const percent = ((received - cost) * 100) / cost;
      return `${Math.abs(percent)}% ${percent >= 0 ? 'profit' : 'loss'}`;
    },
  },
  {
    question:
      'For the college fest, a stall buys 150 T-shirts at ₹240 each and marks them 50% above the cost price. 60% of the T-shirts sell at the marked price, 30% sell at a discount of x%, and the remaining 10% are given away free to volunteers. If the stall still makes an overall profit of 26%, find x. (Answer as a number, without the % sign)',
    type: 'numeric',
    options: [],
    correctAnswer: '20',
    explanation: [
      '1. Total cost = 150 × 240 = ₹36,000. Marked price = 240 × 1.5 = ₹360.',
      '2. Revenue needed for a 26% profit = 36,000 × 1.26 = ₹45,360.',
      '3. 60% of 150 = 90 T-shirts at ₹360 bring in 90 × 360 = ₹32,400.',
      '4. The 30% lot (45 T-shirts) must bring in 45,360 − 32,400 = ₹12,960, i.e. 12,960 ÷ 45 = ₹288 each. The 15 free T-shirts bring in nothing.',
      '5. Discount = (360 − 288) ÷ 360 × 100 = 72 ÷ 360 × 100 = 20%.',
      '',
      '**Answer: 20**',
    ].join('\n'),
    shortcut:
      'Work with totals: (revenue needed) − (revenue already earned) is what the discounted lot must fetch; turn that into a per-item price and compare it with the marked price.',
    topic: 'Profit & Loss',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Accenture', 'Amazon'],
    verify() {
      const count = 150;
      const cost = count * 240;
      const marked = (240 * (100 + 50)) / 100;
      const atFullPrice = (count * 60) / 100;
      const atDiscount = (count * 30) / 100;
      // Try discounts in steps of 0.5%; revenue must be exactly 126% of the cost.
      const discount = only(
        range(0, 200)
          .map((k) => k / 2)
          .filter((d) => {
            const revenue = atFullPrice * marked + (atDiscount * marked * (100 - d)) / 100;
            return revenue * 100 === cost * 126;
          }),
      );
      return discount;
    },
  },
];
