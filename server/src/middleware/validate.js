import { badRequest } from '../utils/httpError.js';

function formatIssues(error) {
  return error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

/**
 * Validates req.body / req.query / req.params with zod schemas.
 * Parsed (typed + stripped) values are stored on req.valid.{body,query,params}.
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    req.valid = req.valid || {};
    for (const [key, schema] of Object.entries({ body, query, params })) {
      if (!schema) continue;
      const result = schema.safeParse(req[key] ?? {});
      if (!result.success) {
        const issues = formatIssues(result.error);
        return next(badRequest(issues[0]?.message || 'Invalid input.', issues));
      }
      req.valid[key] = result.data;
    }
    next();
  };
}
