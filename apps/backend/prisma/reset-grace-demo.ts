import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Unlink Grace's meters so the demo starts at the first-time flow:
  // login → enter meter number → confirm ESCOM name → start using.
  const result = await prisma.meter.updateMany({
    where: { customer: { phone: "+265991234567" } },
    data: { customerId: null, claimedAt: null },
  });
  console.log("Unlinked", result.count, "meter(s) from Grace — she starts with no meters");

  const meters = await prisma.meter.findMany({
    where: { customerId: null },
    select: { meterNumber: true, customerName: true, region: true, status: true },
  });
  console.log("Available to claim (unclaimed provisioned meters):");
  for (const m of meters) {
    console.log(`  ${m.meterNumber} — ${m.customerName} (${m.region}, ${m.status})`);
  }
}

main().finally(() => prisma.$disconnect());
