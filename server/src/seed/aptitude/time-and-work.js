// Time & Work: combined work, efficiency, pipes and cisterns, work and wages, people joining or leaving.

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

// Exact fractions so that rates such as 1/12 + 1/18 never pick up floating-point error.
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
const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
const value = (a) => a.n / a.d;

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
      'Aarav can build the website for the college fest alone in 12 days, while Priya can build it alone in 18 days. If they work on it together, how many days will they take? (Answer in days; give a decimal if needed)',
    type: 'numeric',
    options: [],
    correctAnswer: '7.2',
    explanation: [
      '1. Take the total work as LCM(12, 18) = 36 units.',
      '2. Aarav does 36 ÷ 12 = 3 units a day and Priya does 36 ÷ 18 = 2 units a day.',
      '3. Together they do 3 + 2 = 5 units a day.',
      '4. Time taken = 36 ÷ 5 = 7.2 days.',
      '',
      '**Answer: 7.2**',
    ].join('\n'),
    shortcut: 'Two people who take a and b days alone take ab/(a + b) days together: 12 × 18 ÷ 30 = 7.2.',
    topic: 'Time & Work',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Cognizant'],
    verify() {
      const perDay = add(frac(1, 12), frac(1, 18)); // fraction of the site built per day
      return value(div(frac(1), perDay));
    },
  },
  {
    question:
      'Meera is 50% more efficient than Kabir. Kabir alone takes 30 days to digitise the records of the department library. How many days will Meera alone take to do the same work?',
    type: 'mcq',
    options: ['15 days', '20 days', '22.5 days', '45 days'],
    correctAnswer: '20 days',
    explanation: [
      '1. 50% more efficient means Meera does 1.5 times as much work per day as Kabir, so their efficiencies are in the ratio 3 : 2.',
      '2. Time taken is inversely proportional to efficiency, so their times are in the ratio 2 : 3.',
      "3. Meera's time = 30 × 2/3 = 20 days.",
      "4. Halving Kabir's time (15 days) would mean Meera is twice as efficient, i.e. 100% more efficient, not 50%.",
      '',
      '**Answer: 20 days**',
    ].join('\n'),
    shortcut: "If A is x% more efficient than B, A needs 100/(100 + x) of B's time: 30 × 100/150 = 20 days.",
    topic: 'Time & Work',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Wipro', 'Capgemini'],
    verify() {
      const kabirPerDay = frac(1, 30);
      const meeraPerDay = mul(kabirPerDay, frac(100 + 50, 100));
      return `${value(div(frac(1), meeraPerDay))} days`;
    },
  },
  {
    question:
      'The water tank on a hostel terrace can be filled by pipe A in 6 hours and by pipe B in 8 hours. A leak at the bottom can empty the full tank in 12 hours. If both pipes are opened when the tank is empty and the leak keeps draining water, how long will it take to fill the tank?',
    type: 'mcq',
    options: ['2 hours 40 minutes', '4 hours 8 minutes', '4 hours 48 minutes', '5 hours 20 minutes'],
    correctAnswer: '4 hours 48 minutes',
    explanation: [
      '1. Take the capacity of the tank as LCM(6, 8, 12) = 24 units.',
      '2. Pipe A fills 24 ÷ 6 = 4 units an hour, pipe B fills 24 ÷ 8 = 3 units an hour and the leak drains 24 ÷ 12 = 2 units an hour.',
      '3. Net filling rate = 4 + 3 − 2 = 5 units an hour.',
      '4. Time = 24 ÷ 5 = 4.8 hours = 4 hours + 0.8 × 60 minutes = 4 hours 48 minutes.',
      "5. Adding the leak's rate instead of subtracting it gives 24 ÷ 9 = 2 hours 40 minutes, and reading 4.8 hours as '4 hours 8 minutes' is a common slip.",
      '',
      '**Answer: 4 hours 48 minutes**',
    ].join('\n'),
    shortcut: 'Take the capacity as the LCM of all the times so that every pipe has a whole-number rate; inlets add, outlets and leaks subtract.',
    topic: 'Time & Work',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['Infosys', 'Accenture'],
    verify() {
      const perHour = sub(add(frac(1, 6), frac(1, 8)), frac(1, 12));
      const perMinute = div(perHour, frac(60));
      let filled = frac(0);
      let minutes = 0;
      while (cmp(filled, frac(1)) < 0) {
        filled = add(filled, perMinute);
        minutes += 1;
      }
      if (cmp(filled, frac(1)) !== 0) throw new Error('the tank does not fill in a whole number of minutes');
      return `${Math.floor(minutes / 60)} hours ${minutes % 60} minutes`;
    },
  },
  {
    question:
      'Setting up the new computer lab pays ₹9,000 in total. Aarav alone can finish the job in 10 days, Priya alone in 15 days and Kabir alone in 30 days. All three start together, but Aarav leaves after 2 days, and Priya and Kabir finish the rest. If the money is shared in proportion to the work each person does, how much does Priya get?',
    type: 'mcq',
    options: ['₹3,000', '₹4,000', '₹4,500', '₹4,800'],
    correctAnswer: '₹4,800',
    explanation: [
      '1. Take the total work as LCM(10, 15, 30) = 30 units. Per day, Aarav does 3 units, Priya 2 units and Kabir 1 unit.',
      '2. First 2 days, all three: 2 × (3 + 2 + 1) = 12 units (Aarav 6, Priya 4, Kabir 2).',
      '3. The remaining 30 − 12 = 18 units are done by Priya and Kabir at 2 + 1 = 3 units a day, which takes 6 more days (Priya 12, Kabir 6).',
      '4. Work done: Aarav 6, Priya 4 + 12 = 16, Kabir 2 + 6 = 8 units (total 30).',
      "5. Priya's share = 16/30 × 9,000 = ₹4,800.",
      '6. Sharing by days worked (2 : 8 : 8 gives ₹4,000) or by efficiency alone (3 : 2 : 1 gives ₹3,000) is wrong, because pay follows the work actually done.',
      '',
      '**Answer: ₹4,800**',
    ].join('\n'),
    shortcut: "Wages are shared in the ratio of work done, which is efficiency × days worked; with LCM units each person's units over the total give their share of the pay.",
    topic: 'Time & Work',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['TCS', 'Capgemini'],
    verify() {
      const perDay = { Aarav: frac(1, 10), Priya: frac(1, 15), Kabir: frac(1, 30) };
      const done = { Aarav: frac(0), Priya: frac(0), Kabir: frac(0) };
      let remaining = frac(1);
      for (let day = 1; cmp(remaining, frac(0)) > 0; day += 1) {
        const team = day <= 2 ? ['Aarav', 'Priya', 'Kabir'] : ['Priya', 'Kabir'];
        const teamPerDay = team.reduce((sum, name) => add(sum, perDay[name]), frac(0));
        // On the last day the team may only need part of the day.
        const partOfDay = cmp(teamPerDay, remaining) > 0 ? div(remaining, teamPerDay) : frac(1);
        for (const name of team) done[name] = add(done[name], mul(perDay[name], partOfDay));
        remaining = sub(remaining, mul(teamPerDay, partOfDay));
      }
      return inr(value(mul(frac(9_000), done.Priya)));
    },
  },
  {
    question:
      'A team of 12 interns can finish labelling a dataset in 20 days. All 12 work for the first 5 days, after which 3 interns leave. After another 5 days, 3 new interns join, and each of them works twice as fast as one of the original interns. In how many days in total is the dataset finished? (Answer in days)',
    type: 'numeric',
    options: [],
    correctAnswer: '19',
    explanation: [
      '1. Total work = 12 interns × 20 days = 240 units, where 1 unit is what an original intern does in a day.',
      '2. Days 1–5: 12 × 5 = 60 units done, so 240 − 60 = 180 units remain.',
      '3. Days 6–10: 9 × 5 = 45 units done, so 180 − 45 = 135 units remain.',
      '4. From day 11: 9 original interns do 9 units a day and the 3 new interns do 3 × 2 = 6 units a day, i.e. 15 units a day.',
      '5. The remaining 135 units take 135 ÷ 15 = 9 days (days 11–19).',
      '6. Total time = 5 + 5 + 9 = 19 days.',
      '',
      '**Answer: 19**',
    ].join('\n'),
    shortcut: 'Turn the job into person-days (people × days is fixed for a given job), subtract the work done in each phase, and count a worker who is twice as fast as two people.',
    topic: 'Time & Work',
    difficulty: 'Hard',
    timeLimit: 105,
    companyTags: ['Infosys', 'Amazon'],
    verify() {
      const totalWork = 12 * 20;
      let done = 0;
      let day = 0;
      while (done < totalWork) {
        day += 1;
        const unitsToday = day <= 5 ? 12 : day <= 10 ? 12 - 3 : 12 - 3 + 3 * 2;
        done += unitsToday;
      }
      if (done !== totalWork) throw new Error('the work finishes part-way through a day');
      return day;
    },
  },
];
