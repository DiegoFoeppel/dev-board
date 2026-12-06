import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { ReorderError } from "../shared/rules";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new HttpError(404, "not_found", `${what} not found`);

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    res.status(400).json({ error: { code: "validation_error", message } });
  } else if (err instanceof ReorderError) {
    res.status(409).json({ error: { code: "invalid_reorder", message: err.message } });
  } else if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } else if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: { code: "bad_json", message: "invalid JSON body" } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: "internal", message: "internal server error" } });
  }
};
