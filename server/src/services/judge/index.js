import { HttpError } from '../../utils/httpError.js';

// Placeholder until the Judge0 integration lands (Phase 3).
export function createJudgeProvider() {
  return {
    name: 'judge0-ce',
    async execute() {
      throw new HttpError(501, 'Code execution is not available yet.');
    },
  };
}
