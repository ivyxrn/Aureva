/**
 * Reusable Zod body validation middleware.
 * Ensures malformed payloads are rejected with a clean 400 JSON response.
 */
export function validateBody(schema) {
  return function zodValidationMiddleware(req, res, next) {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid request payload.",
      });
    }
    req.body = parsed.data;
    return next();
  };
}
