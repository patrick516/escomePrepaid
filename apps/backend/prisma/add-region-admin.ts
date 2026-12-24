import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.admin.findUnique({ where: { email: "central-admin@tranptech.com" } });
  if (existing) {
    console.log("Region admin already exists:", existing.email, existing.region);
    return;
  }
  const passwordHash = await bcrypt.hash("CentralAdmin123!", 10);
  const admin = await prisma.admin.create({
    data: {
      email: "central-admin@tranptech.com",
      passwordHash,
      role: "REGION_ADMIN",
      region: "CENTRAL",
    },
  });
  console.log("Created region admin:", admin.email, admin.region);
}

main().finally(() => prisma.$disconnect());
