import { NextFunction, Request, Response } from "express";
import { AnyZodObject } from "zod";

// Validates req.body / req.query / req.params against a Zod schema.
// On success, replaces req.body with the parsed (typed + defaulted) data.
export function validate(schema: AnyZodObject) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    req.body = parsed.body ?? req.body;
    if (parsed.query) {
      Object.assign(req.query, parsed.query);
    }
    next();
  };
}
