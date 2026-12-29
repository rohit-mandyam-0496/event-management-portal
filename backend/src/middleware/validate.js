const AppError = require("../utils/AppError");

/** Parses req[source] with a zod schema and exposes the result on req.valid[source]. */
const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      throw new AppError(422, "Validation failed", {
        details: result.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };

module.exports = validate;
