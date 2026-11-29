// Logical Reasoning: coding-decoding, direction sense, blood relations, syllogism, seating arrangement.
// Each verify() encodes the puzzle (rule search, coordinates, a family graph, Venn models, all seatings).

const range = (from, to, step = 1) => Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);

function only(solutions) {
  if (solutions.length !== 1) throw new Error(`expected exactly one solution, found ${solutions.length}`);
  return solutions[0];
}

function* permutations(items) {
  if (items.length === 0) {
    yield [];
    return;
  }
  for (let i = 0; i < items.length; i += 1) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) yield [items[i], ...tail];
  }
}

const A = 'A'.charCodeAt(0);
const shiftLetter = (letter, by) => String.fromCharCode(A + ((((letter.charCodeAt(0) - A + by) % 26) + 26) % 26));

// Blood-relation puzzle: Meera's family, including decoys (her maternal uncle's son, her sister's son).
const family = {
  nani: { gender: 'F' },
  nana: { gender: 'M' },
  mother: { gender: 'F', parents: ['nana', 'nani'] },
  mama: { gender: 'M', parents: ['nana', 'nani'] },
  mami: { gender: 'F' },
  father: { gender: 'M' },
  meera: { gender: 'F', parents: ['father', 'mother'] },
  kabir: { gender: 'M', parents: ['father', 'mother'] },
  tara: { gender: 'F', parents: ['father', 'mother'] },
  tarasHusband: { gender: 'M' },
  vivaan: { gender: 'M', parents: ['tarasHusband', 'tara'] },
  rohan: { gender: 'M', parents: ['mama', 'mami'] },
};
const parentsOf = (person) => family[person].parents ?? [];
const parentOfGender = (person, gender) => parentsOf(person).find((p) => family[p].gender === gender);
const spouseOf = (person) =>
  only([
    ...new Set(
      Object.keys(family)
        .filter((child) => parentsOf(child).includes(person))
        .flatMap((child) => parentsOf(child).filter((p) => p !== person)),
    ),
  ]);
const areSiblings = (a, b) => a !== b && parentsOf(a).length > 0 && parentsOf(a).every((p) => parentsOf(b).includes(p));

function relation(person, to) {
  const male = family[person].gender === 'M';
  if (areSiblings(person, to)) return male ? 'Brother' : 'Sister';
  if (parentsOf(person).some((p) => parentsOf(to).some((q) => areSiblings(p, q)))) return 'Cousin';
  if (areSiblings(person, parentOfGender(to, 'F'))) return male ? 'Maternal uncle' : 'Maternal aunt';
  if (parentsOf(person).some((p) => areSiblings(p, to))) return male ? 'Nephew' : 'Niece';
  return 'Unrelated';
}

export default [
  {
    question: 'In a certain code language, **CAMPUS** is written as **DCPTZY**. How is **HOSTEL** written in that code?',
    type: 'mcq',
    options: ['IPTUFM', 'IQVXJR', 'HPUWIQ', 'NTWWGM'],
    correctAnswer: 'IQVXJR',
    explanation: [
      '1. Compare letter by letter: C → D (+1), A → C (+2), M → P (+3), P → T (+4), U → Z (+5), S → Y (+6).',
      '2. So the k-th letter moves k places forward in the alphabet.',
      '3. HOSTEL: H + 1 = I, O + 2 = Q, S + 3 = V, T + 4 = X, E + 5 = J, L + 6 = R.',
      '',
      '**Answer: IQVXJR**',
    ].join('\n'),
    shortcut: 'Write the alphabet positions (A = 1 … Z = 26) and subtract letter by letter; a growing shift such as +1, +2, +3 is one of the most common coding patterns.',
    topic: 'Logical Reasoning',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['TCS', 'Infosys'],
    verify() {
      // Try every rule "the k-th letter moves a × k + b places", optionally reversing the word first.
      const codes = new Set();
      for (const reverse of [false, true]) {
        for (const a of range(-3, 3)) {
          for (const b of range(-13, 13)) {
            const encode = (word) => {
              const letters = reverse ? [...word].reverse() : [...word];
              return letters.map((letter, i) => shiftLetter(letter, a * (i + 1) + b)).join('');
            };
            if (encode('CAMPUS') === 'DCPTZY') codes.add(encode('HOSTEL'));
          }
        }
      }
      return only([...codes]);
    },
  },
  {
    question:
      'Priya starts from the hostel gate and walks 6 km north. She then turns right and walks 8 km, and then turns right again and walks 12 km. How far is she from the hostel gate, and in which direction?',
    type: 'mcq',
    options: ['10 km, South-East', '10 km, North-East', '14 km, South-East', '26 km, South'],
    correctAnswer: '10 km, South-East',
    explanation: [
      '1. Put the gate at (0, 0), with east along +x and north along +y.',
      '2. 6 km north takes her to (0, 6). Turning right from north means facing east, so 8 km takes her to (8, 6).',
      '3. Turning right from east means facing south, so 12 km takes her to (8, −6).',
      '4. Distance = √(8² + 6²) = √100 = 10 km.',
      '5. She is 8 km east and 6 km south of the gate, i.e. to the south-east.',
      '',
      '**Answer: 10 km, South-East**',
    ].join('\n'),
    shortcut: 'Track the net east–west and north–south distances separately and finish with Pythagoras; a right turn moves N → E → S → W.',
    topic: 'Logical Reasoning',
    difficulty: 'Easy',
    timeLimit: 45,
    companyTags: ['Wipro', 'Cognizant'],
    verify() {
      let [x, y] = [0, 0];
      let [dx, dy] = [0, 1]; // facing north
      const turnRight = () => {
        [dx, dy] = [dy, -dx];
      };
      const walk = (km) => {
        x += dx * km;
        y += dy * km;
      };
      walk(6);
      turnRight();
      walk(8);
      turnRight();
      walk(12);
      const distance = Math.hypot(x, y);
      if (!Number.isInteger(distance)) throw new Error('distance is not a whole number of km');
      const northSouth = y > 0 ? 'North' : y < 0 ? 'South' : '';
      const eastWest = x > 0 ? 'East' : x < 0 ? 'West' : '';
      return `${distance} km, ${[northSouth, eastWest].filter(Boolean).join('-')}`;
    },
  },
  {
    question:
      'Pointing to a boy in a family photograph, Meera says, "His mother is the only daughter of my father\'s mother-in-law." How is the boy related to Meera?',
    type: 'mcq',
    options: ['Brother', 'Cousin', 'Maternal uncle', 'Nephew'],
    correctAnswer: 'Brother',
    explanation: [
      "1. Meera's father's mother-in-law is the mother of his wife, i.e. Meera's maternal grandmother.",
      "2. The only daughter of Meera's maternal grandmother is Meera's mother.",
      "3. So the boy's mother is Meera's mother, which makes the boy Meera's brother.",
      '',
      '**Answer: Brother**',
    ].join('\n'),
    shortcut: "Decode from the speaker outwards ('my father' → 'his mother-in-law' → 'her only daughter') and replace each step with one known person before moving on.",
    topic: 'Logical Reasoning',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Infosys', 'Accenture'],
    verify() {
      const father = parentOfGender('meera', 'M');
      const motherInLaw = parentOfGender(spouseOf(father), 'F');
      const daughters = Object.keys(family).filter((p) => family[p].gender === 'F' && parentsOf(p).includes(motherInLaw));
      const boysMother = only(daughters);
      const boy = only(Object.keys(family).filter((p) => p !== 'meera' && family[p].gender === 'M' && parentOfGender(p, 'F') === boysMother));
      return relation(boy, 'meera');
    },
  },
  {
    question:
      '**Statements:**\n1. All interns are coders.\n2. Some coders are designers.\n3. No designer is a tester.\n\n**Conclusions:**\nI. Some interns are designers.\nII. Some coders are not testers.\n\nAssuming the statements are true, which of the conclusions logically follow?',
    type: 'mcq',
    options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    correctAnswer: 'Only II follows',
    explanation: [
      '1. All interns are coders and some coders are designers, but the designers among the coders need not include any intern (draw the interns away from the designers). So I does not necessarily follow.',
      '2. Some coders are designers, and no designer is a tester, so those coders who are designers are definitely not testers. II follows.',
      '',
      '**Answer: Only II follows**',
    ].join('\n'),
    shortcut: 'A conclusion follows only if it holds in every possible Venn diagram; try to draw one diagram in which it fails (here, interns drawn away from designers rules out I).',
    topic: 'Logical Reasoning',
    difficulty: 'Medium',
    timeLimit: 60,
    companyTags: ['Capgemini', 'TCS'],
    verify() {
      // A model chooses which of the 16 Venn regions are non-empty; region bit i = inside sets[i].
      const sets = ['interns', 'coders', 'designers', 'testers'];
      const inside = (region, name) => ((region >> sets.indexOf(name)) & 1) === 1;
      const regions = range(0, 2 ** sets.length - 1);
      let models = 0;
      let alwaysI = true;
      let alwaysII = true;
      for (let model = 1; model < 2 ** regions.length; model += 1) {
        const occupied = regions.filter((r) => (model >> r) & 1);
        const some = (test) => occupied.some(test);
        if (!sets.every((s) => some((r) => inside(r, s)))) continue; // every group has members
        const statements =
          !some((r) => inside(r, 'interns') && !inside(r, 'coders')) &&
          some((r) => inside(r, 'coders') && inside(r, 'designers')) &&
          !some((r) => inside(r, 'designers') && inside(r, 'testers'));
        if (!statements) continue;
        models += 1;
        alwaysI &&= some((r) => inside(r, 'interns') && inside(r, 'designers'));
        alwaysII &&= some((r) => inside(r, 'coders') && !inside(r, 'testers'));
      }
      if (models === 0) throw new Error('the statements are contradictory');
      if (alwaysI && alwaysII) return 'Both I and II follow';
      if (alwaysI) return 'Only I follows';
      if (alwaysII) return 'Only II follows';
      return 'Neither I nor II follows';
    },
  },
  {
    question:
      'Seven friends, Aarav, Priya, Kabir, Meera, Rohan, Sneha and Tanvi, sit in a row facing north for a placement-cell photo.\n- Tanvi sits exactly in the middle of the row.\n- Rohan and Sneha sit at the two ends.\n- Kabir sits immediately to the right of Meera.\n- Exactly two people sit between Priya and Meera.\n- Rohan does not sit next to Kabir.\n- Aarav sits somewhere to the left of Tanvi.\n\nWho sits second from the right end?',
    type: 'mcq',
    options: ['Kabir', 'Meera', 'Sneha', 'Aarav'],
    correctAnswer: 'Kabir',
    explanation: [
      "1. Number the seats 1 to 7 from left to right. Everyone faces north, so a person's right is the next higher seat.",
      '2. Tanvi is in seat 4, and Rohan and Sneha take seats 1 and 7, so Aarav, Priya, Kabir and Meera fill seats 2, 3, 5 and 6.',
      '3. Meera and Kabir sit side by side with Kabir on the right: seats (2, 3) or (5, 6).',
      '4. If Meera is in seat 2 and Kabir in 3, Priya must be in seat 5 (two people between), which leaves seat 6 for Aarav, but Aarav must be left of Tanvi. This case fails.',
      '5. So Meera is in seat 5 and Kabir in 6, Priya is in seat 2 (seats 3 and 4 lie between her and Meera) and Aarav is in seat 3.',
      '6. Rohan is not next to Kabir (seat 6), so Rohan is in seat 1 and Sneha in seat 7.',
      '7. The row is Rohan, Priya, Aarav, Tanvi, Meera, Kabir, Sneha, so the person second from the right end (seat 6) is Kabir.',
      '',
      '**Answer: Kabir**',
    ].join('\n'),
    shortcut: 'Place the fixed clues first (middle seat, ends), then the blocks (pairs sitting together or a set distance apart), and use the negative clues last to break ties.',
    topic: 'Logical Reasoning',
    difficulty: 'Hard',
    timeLimit: 120,
    companyTags: ['Cognizant', 'Zoho'],
    verify() {
      const friends = ['Aarav', 'Priya', 'Kabir', 'Meera', 'Rohan', 'Sneha', 'Tanvi'];
      const valid = [];
      for (const row of permutations(friends)) {
        // row[0] is the left end; facing north, "to the right of" means a higher index.
        const seat = Object.fromEntries(row.map((name, i) => [name, i]));
        const last = row.length - 1;
        const fits =
          seat.Tanvi === last / 2 &&
          [seat.Rohan, seat.Sneha].sort((a, b) => a - b).join() === `0,${last}` &&
          seat.Kabir === seat.Meera + 1 &&
          Math.abs(seat.Priya - seat.Meera) === 3 &&
          Math.abs(seat.Rohan - seat.Kabir) !== 1 &&
          seat.Aarav < seat.Tanvi;
        if (fits) valid.push(row);
      }
      const row = only(valid);
      return row[row.length - 2];
    },
  },
];
