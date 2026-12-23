import "dotenv/config";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// One shared Prisma Client for the whole backend. Importing the
// generated client from its explicit output path (rather than
// "@prisma/client") avoids a monorepo hoisting mismatch, where the
// generated code and the installed package can resolve from
// different node_modules folders.
const globalForPrisma = global as unknown as { prisma: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
