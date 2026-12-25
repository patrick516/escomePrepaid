import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

const REGIONS = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"] as const;

// GET /api/admin/regions — per-region overview for the Settings region
// cards: counts, admins, revenue. REGION_ADMINs only get their own region.
router.get("/", async (req: AuthedRequest, res) => {
  const admin = req.admin!;
  const isSuper = admin.role === "SUPER_ADMIN" || !admin.region;
  const regions = isSuper ? REGIONS : [admin.region!];

  const [admins, meterCounts, revenueTxns, customerCounts] = await Promise.all([
    prisma.admin.findMany({
      where: { region: { in: regions as any } },
      select: { id: true, email: true, role: true, region: true, createdAt: true },
    }),
    prisma.meter.groupBy({ by: ["region"], _count: true, where: { region: { in: regions as any } } }),
    prisma.transaction.findMany({
      where: {
        status: "SUCCESS",
        meter: { region: { in: regions as any } },
      },
      select: { amountMWK: true, meter: { select: { region: true } }, createdAt: true },
    }),
    prisma.customer.groupBy({
      by: ["id"],
      where: { meters: { some: { region: { in: regions as any } } } },
    }),
  ]);

  // Customer count per region (a customer with meters in 2 regions counts in both).
  const custPerRegion = new Map<string, Set<string>>();
  const customersWithMeters = await prisma.customer.findMany({
    where: { meters: { some: { region: { in: regions as any } } } },
    select: { id: true, meters: { select: { region: true } } },
  });
  for (const c of customersWithMeters) {
    for (const m of c.meters) {
      if (!custPerRegion.has(m.region)) custPerRegion.set(m.region, new Set());
      custPerRegion.get(m.region)!.add(c.id);
    }
  }

  const result = regions.map((region) => ({
    region,
    admins: admins.filter((a) => a.region === region),
    meters: meterCounts.find((m) => m.region === region)?._count ?? 0,
    customers: custPerRegion.get(region)?.size ?? 0,
    revenue: revenueTxns
      .filter((t) => t.meter.region === region)
      .reduce((s, t) => s + Number(t.amountMWK), 0),
  }));

  res.json({ regions: result, totalCustomers: customerCounts.length });
});

export default router;
