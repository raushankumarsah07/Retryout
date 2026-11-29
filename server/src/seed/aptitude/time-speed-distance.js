// Time-Speed-Distance: trains and platforms, average speed, boats and streams, catching up, relative speed.

const range = (from, to, step = 1) => Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);

function only(solutions) {
  if (solutions.length !== 1) throw new Error(`expected exactly one solution, found ${solutions.length}`);
  return solutions[0];
}

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

// Exact fractions, so that speeds such as 54 km/h = 15 m/s or 72/(15 − c) compare without rounding error.
function frac(n, d = 1) {
  if (d === 0) throw new Error('division by zero');
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);
const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
const value = (a) => a.n / a.d;

// km/h -> m/s
const metresPerSecond = (kmph) => frac(kmph * 1_000, 3_600);

export default [
  {
    question:
      'A 280 m long intercity express running at 54 km/h crosses a platform completely in 32 seconds. What is the length of the platform? (Answer in metres)',
    type: 'numeric',
    options: [],
    correctAnswer: '200',
    explanation: [
      '1. Speed = 54 × 5/18 = 15 m/s.',
      '2. Distance covered while crossing the platform = 15 × 32 = 480 m.',
      '3. This distance is the length of the train plus the length of the platform, so the platform is 480 − 280 = 200 m long.',
      '',
      '**Answer: 200**',
    ].join('\n'),
    shortcut: "To cross a platform, a train covers its own length plus the platform's length; multiply km/h by 5/18 to get m/s.",
    topic: 'Time-Speed-Distance',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Wipro'],
    verify() {
      const speed = metresPerSecond(54);
      const lengths = range(1, 5_000).filter((platform) => cmp(div(frac(280 + platform), speed), frac(32)) === 0);
      return only(lengths);
    },
  },
  {
    question:
      'Priya rides her scooter from her PG to her internship office at 30 km/h and returns along the same route at 45 km/h. What is her average speed for the whole round trip?',
    type: 'mcq',
    options: ['35 km/h', '36 km/h', '37.5 km/h', '40 km/h'],
    correctAnswer: '36 km/h',
    explanation: [
      '1. Take the one-way distance as 9 km (any distance gives the same answer).',
      '2. Time going = 9 ÷ 30 = 0.3 hours; time returning = 9 ÷ 45 = 0.2 hours.',
      '3. Total distance = 18 km and total time = 0.5 hours.',
      '4. Average speed = 18 ÷ 0.5 = 36 km/h.',
      '5. The simple average (30 + 45) ÷ 2 = 37.5 km/h is wrong because she spends more time at the slower speed.',
      '',
      '**Answer: 36 km/h**',
    ].join('\n'),
    shortcut: 'For equal distances at speeds a and b, the average speed is 2ab/(a + b) = 2 × 30 × 45 ÷ 75 = 36 km/h.',
    topic: 'Time-Speed-Distance',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Infosys', 'Cognizant'],
    verify() {
      // Average speed = total distance ÷ total time, for many one-way distances; all must agree.
      const averages = range(1, 100).map((km) => {
        const time = add(div(frac(km), frac(30)), div(frac(km), frac(45)));
        return value(div(frac(2 * km), time));
      });
      return `${only([...new Set(averages)])} km/h`;
    },
  },
  {
    question:
      'A ferry has a speed of 15 km/h in still water. It takes 2 hours longer to travel 72 km upstream than to travel 72 km downstream. What is the speed of the current?',
    type: 'mcq',
    options: ['2 km/h', '3 km/h', '4 km/h', '5 km/h'],
    correctAnswer: '3 km/h',
    explanation: [
      '1. Let the speed of the current be c km/h. Upstream speed = 15 − c and downstream speed = 15 + c.',
      '2. 72/(15 − c) − 72/(15 + c) = 2.',
      '3. Combining the fractions: 72 × 2c ÷ (225 − c²) = 2, so 72c = 225 − c², i.e. c² + 72c − 225 = 0.',
      '4. (c + 75)(c − 3) = 0, and speed cannot be negative, so c = 3.',
      '5. Check: upstream takes 72 ÷ 12 = 6 hours and downstream takes 72 ÷ 18 = 4 hours, a difference of 2 hours.',
      '',
      '**Answer: 3 km/h**',
    ].join('\n'),
    shortcut: 'Plug the options in instead of solving the quadratic: c = 3 gives 72/12 − 72/18 = 6 − 4 = 2 hours at once.',
    topic: 'Time-Speed-Distance',
    difficulty: 'Medium',
    timeLimit: 75,
    companyTags: ['Accenture', 'HCL'],
    verify() {
      const still = frac(15);
      // Every current speed in steps of 0.25 km/h below the ferry's own speed.
      const currents = range(1, 59)
        .map((k) => frac(k, 4))
        .filter((c) => {
          const upstreamHours = div(frac(72), sub(still, c));
          const downstreamHours = div(frac(72), add(still, c));
          return cmp(sub(upstreamHours, downstreamHours), frac(2)) === 0;
        });
      return `${value(only(currents))} km/h`;
    },
  },
  {
    question:
      'Aarav leaves the hostel and walks towards the railway station at 6 km/h. 25 minutes later, Kabir leaves the hostel on a bicycle and rides along the same road at 16 km/h. Kabir catches up with Aarav exactly at the station. How far is the station from the hostel? (Answer in km)',
    type: 'numeric',
    options: [],
    correctAnswer: '4',
    explanation: [
      '1. In 25 minutes Aarav walks 6 × 25/60 = 2.5 km.',
      '2. Kabir closes the gap at 16 − 6 = 10 km/h, so he needs 2.5 ÷ 10 = 0.25 hours = 15 minutes.',
      '3. Distance to the station = 16 × 0.25 = 4 km.',
      '4. Check: Aarav has walked for 25 + 15 = 40 minutes, and 6 × 40/60 = 4 km.',
      '',
      '**Answer: 4**',
    ].join('\n'),
    shortcut: 'Catch-up time = head start (in km) ÷ relative speed, and for two people moving the same way the relative speed is the difference of their speeds.',
    topic: 'Time-Speed-Distance',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Cognizant', 'Wipro'],
    verify() {
      const headStart = 25 * 60; // seconds
      for (let t = headStart; t <= 24 * 3_600; t += 1) {
        const aarav = frac(6 * t, 3_600); // km from the hostel
        const kabir = frac(16 * (t - headStart), 3_600);
        if (cmp(kabir, aarav) >= 0) {
          if (cmp(kabir, aarav) !== 0) throw new Error('Kabir catches up between whole seconds');
          return value(kabir);
        }
      }
      throw new Error('Kabir never catches up');
    },
  },
  {
    question:
      'A local train overtakes Kabir, who is cycling at 18 km/h in the same direction, in 18 seconds. A little later it passes Meera, who is walking towards it at 6 km/h, in 9 seconds. Treating Kabir and Meera as points, what is the length of the train?',
    type: 'mcq',
    options: ['60 m', '90 m', '105 m', '120 m'],
    correctAnswer: '120 m',
    explanation: [
      '1. Let the speed of the train be v km/h and its length L metres. Multiply by 5/18 to convert km/h to m/s.',
      '2. Overtaking Kabir (same direction): relative speed = (v − 18) × 5/18 m/s, so L = (v − 18) × 5/18 × 18 = 5(v − 18).',
      '3. Passing Meera (opposite directions): relative speed = (v + 6) × 5/18 m/s, so L = (v + 6) × 5/18 × 9 = 2.5(v + 6).',
      '4. 5v − 90 = 2.5v + 15, so 2.5v = 105 and v = 42 km/h.',
      '5. L = 5 × (42 − 18) = 120 m (check: 2.5 × (42 + 6) = 120 m).',
      '',
      '**Answer: 120 m**',
    ].join('\n'),
    shortcut: 'Write the length twice, once with the same-direction relative speed (difference) and once with the opposite-direction relative speed (sum), and equate the two.',
    topic: 'Time-Speed-Distance',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['TCS', 'Zoho'],
    verify() {
      const lengths = [];
      for (let kmph = 19; kmph <= 300; kmph += 1) {
        for (let metres = 1; metres <= 2_000; metres += 1) {
          const overtakeSeconds = div(frac(metres), metresPerSecond(kmph - 18));
          const passSeconds = div(frac(metres), metresPerSecond(kmph + 6));
          if (cmp(overtakeSeconds, frac(18)) === 0 && cmp(passSeconds, frac(9)) === 0) lengths.push(metres);
        }
      }
      return `${only(lengths)} m`;
    },
  },
];
