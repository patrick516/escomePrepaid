import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./auth";

export interface CustomerAuthedRequest extends Request {
  customer?: { id: string; name: string; phone: string };
}

export function requireCustomerAuth(
  req: CustomerAuthedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid authorization header" });
  }

  try {
    const token = header.slice("Bearer ".length);
    req.customer = jwt.verify(token, JWT_SECRET) as CustomerAuthedRequest["customer"];
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
