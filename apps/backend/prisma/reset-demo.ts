import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Remove test customers created during E2E with malformed phones or one-off tests
  const badPhones = await prisma.customer.deleteMany({
    where: {
      OR: [
        { phone: "+26599" },
        { phone: "+265990000001" },
        { phone: { startsWith: "+2659947" } }, // the one from this test round
        { phone: { startsWith: "+265991111" } }, // E2E Tester
      ],
    },
  });
  console.log("Removed", badPhones.count, "test customer(s)");

  // Unclaim all meters so first-time register flow can be demoed fresh
  const unclaimed = await prisma.meter.updateMany({
    data: { customerId: null, claimedAt: null },
  });
  console.log("Unclaimed", unclaimed.count, "meter(s) — all available for first-time register");

  const meters = await prisma.meter.findMany({
    select: { meterNumber: true, customerName: true, region: true },
  });
  console.log("Claimable meters:");
  for (const m of meters) console.log(`  ${m.meterNumber} — ${m.customerName} (${m.region})`);

  const customers = await prisma.customer.findMany({ select: { name: true, phone: true } });
  console.log("Remaining customers:");
  for (const c of customers) console.log(`  ${c.name} — ${c.phone}`);
}

main().finally(() => prisma.$disconnect());
