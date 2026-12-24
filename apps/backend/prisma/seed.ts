import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "patrics@tranptech.com";
  const password = "ChangeMe123!"; // change after first login

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log("Super admin already exists:", email);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.admin.create({
    data: { email, passwordHash, role: "SUPER_ADMIN", region: null },
  });

  console.log("Created super admin:", admin.email);
  console.log("Password (change this immediately):", password);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
