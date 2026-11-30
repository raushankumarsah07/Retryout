import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const FALLBACK = {
  topics: ['Arrays', 'Strings', 'Linked List', 'Stack/Queue', 'Trees', 'Graphs', 'DP', 'Recursion', 'Sorting/Searching'],
  aptitudeTopics: [
    'Percentages',
    'Profit & Loss',
    'Time & Work',
    'Time-Speed-Distance',
    'Ratios',
    'Probability',
    'Permutations',
    'Number Series',
    'Logical Reasoning',
  ],
  companies: ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini', 'HCL', 'Amazon', 'Microsoft', 'Google', 'Flipkart', 'Zoho'],
  difficulties: ['Easy', 'Medium', 'Hard'],
  languages: [
    { id: 'cpp', label: 'C++', monaco: 'cpp' },
    { id: 'java', label: 'Java', monaco: 'java' },
    { id: 'python', label: 'Python', monaco: 'python' },
    { id: 'javascript', label: 'JavaScript', monaco: 'javascript' },
  ],
  badges: [],
  levels: [],
  communityTags: [],
  xpRules: null,
  resilienceRules: null,
  features: { googleClientId: null, ai: { provider: 'offline', live: false }, judge: { provider: 'judge0-ce' } },
};

const MetaContext = createContext({ ...FALLBACK, loaded: false });

export function MetaProvider({ children }) {
  const [meta, setMeta] = useState(FALLBACK);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get('/meta')
      .then(({ data }) => alive && setMeta({ ...FALLBACK, ...data }))
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => ({ ...meta, loaded }), [meta, loaded]);
  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export const useMeta = () => useContext(MetaContext);
