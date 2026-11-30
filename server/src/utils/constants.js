export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Linked List',
  'Stack/Queue',
  'Trees',
  'Graphs',
  'DP',
  'Recursion',
  'Sorting/Searching',
];

export const APTITUDE_TOPICS = [
  'Percentages',
  'Profit & Loss',
  'Time & Work',
  'Time-Speed-Distance',
  'Ratios',
  'Probability',
  'Permutations',
  'Number Series',
  'Logical Reasoning',
];

export const COMPANIES = [
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Cognizant',
  'Capgemini',
  'HCL',
  'Amazon',
  'Microsoft',
  'Google',
  'Flipkart',
  'Zoho',
];

export const LANGUAGES = [
  { id: 'cpp', label: 'C++', monaco: 'cpp' },
  { id: 'java', label: 'Java', monaco: 'java' },
  { id: 'python', label: 'Python', monaco: 'python' },
  { id: 'javascript', label: 'JavaScript', monaco: 'javascript' },
];
export const LANGUAGE_IDS = LANGUAGES.map((l) => l.id);

export const VERDICTS = [
  'Accepted',
  'Wrong Answer',
  'Time Limit Exceeded',
  'Runtime Error',
  'Compilation Error',
  'Internal Error',
];

export const XP_RULES = {
  solve: { Easy: 10, Medium: 20, Hard: 40 },
  comebackPerFail: 5,
  comebackCap: 25,
  effortPerFail: 1,
  effortCapPerProblem: 5,
  aptitudeCorrect: { Easy: 3, Medium: 5, Hard: 8 },
  aptitudeComeback: 4, // per missed try before a due retry, max 3 counted
  dailyChallenge: 15,
  testCompleted: 10,
  story: 5,
};

export const RESILIENCE_RULES = {
  perFailedAttempt: 10,
  maxCountedFails: 5,
  difficultyMultiplier: { Easy: 1, Medium: 1.5, Hard: 2 },
  aptitudeComeback: 5, // per missed try (max 3), times the difficulty multiplier
};

// Spaced retries: 1 day, then 3 days, then 7 days.
export const RETRY_INTERVAL_DAYS = [1, 3, 7];

export const LEVELS = [
  { level: 1, xp: 0, title: 'Rookie' },
  { level: 2, xp: 100, title: 'Debugger' },
  { level: 3, xp: 300, title: 'Problem Solver' },
  { level: 4, xp: 600, title: 'Comeback Coder' },
  { level: 5, xp: 1000, title: 'Retry Ranger' },
  { level: 6, xp: 1500, title: 'Algorithm Ace' },
  { level: 7, xp: 2100, title: 'Placement Ready' },
  { level: 8, xp: 2800, title: 'Offer Magnet' },
  { level: 9, xp: 3600, title: 'Retry Master' },
  { level: 10, xp: 4500, title: 'Legend' },
];

export const BADGES = [
  { id: 'first-solve', name: 'First Solve', description: 'Cracked your very first problem.', xp: 10, tier: 'bronze' },
  { id: 'streak-7', name: '7-Day Streak', description: 'Practised 7 days in a row.', xp: 30, tier: 'silver' },
  { id: 'fifty-problems', name: '50 Problems', description: 'Solved 50 problems (coding + aptitude).', xp: 50, tier: 'gold' },
  {
    id: 'speed-demon',
    name: 'Speed Demon',
    description: 'Accepted within 5 minutes of opening a problem, or scored 80%+ in a timed test with half the time left.',
    xp: 20,
    tier: 'silver',
  },
  { id: 'comeback-kid', name: 'Comeback Kid', description: 'Solved a problem after 3+ failed attempts.', xp: 25, tier: 'silver', retry: true },
  { id: 'never-give-up', name: 'Never Give Up', description: 'Came back to 10 different problems after failing them.', xp: 40, tier: 'gold', retry: true },
  { id: 'phoenix', name: 'Phoenix', description: 'Solved a Hard problem after 5+ failures.', xp: 60, tier: 'legendary', retry: true },
  { id: 'storyteller', name: 'Storyteller', description: 'Shared your first Retry Story with the community.', xp: 10, tier: 'bronze' },
  { id: 'quant-ace', name: 'Quant Ace', description: 'Scored 100% in a timed aptitude test.', xp: 30, tier: 'gold' },
];

export const BADGE_MAP = Object.fromEntries(BADGES.map((b) => [b.id, b]));

export const COMMENT_KINDS = ['discussion', 'solution', 'story', 'thread'];

// The editorial and community solutions unlock after this many judged submissions (or a solve).
export const SOLUTION_UNLOCK_ATTEMPTS = 3;

export const COMMUNITY_TAGS = [
  'dsa',
  'aptitude',
  'interview',
  'placements',
  'resources',
  'motivation',
  'doubt',
  'off-campus',
  'resume',
];
