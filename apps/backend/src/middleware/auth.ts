import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import type { Region } from "../generated/prisma/client";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-in-production";

export interface AdminJwt {
  id: string;
  role: "SUPER_ADMIN" | "REGION_ADMIN";
  region: Region | null;
}

export interface AuthedRequest extends Request {
  admin?: AdminJwt;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid authorization header" });
  }

  try {
    const token = header.slice("Bearer ".length);
    req.admin = jwt.verify(token, JWT_SECRET) as AdminJwt;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Returns a Prisma `where` fragment that restricts a query to the
// admin's region — or an empty object for a SUPER_ADMIN, who sees everything.
export function regionScope(admin: AdminJwt | undefined) {
  if (!admin || admin.role === "SUPER_ADMIN" || !admin.region) return {};
  return { region: admin.region };
}

export { JWT_SECRET };
