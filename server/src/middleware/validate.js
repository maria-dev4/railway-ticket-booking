import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";

export function validate(schema, source = "body") {
  return function validateRequest(req, res, next) {
    try {
      const value = schema.parse(req[source]);

      if (source === "query") {
        req.validatedQuery = value;
      } else {
        req[source] = value;
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }));
        throw new AppError(details[0]?.message || "Invalid request", 422, details);
      }

      next(error);
    }
  };
}
