import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, regionScope, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/search?q= — one global search across customers, meters
// and transactions. Region-scoped for REGION_ADMINs.
router.get("/", async (req: AuthedRequest, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) {
    return res.json({ customers: [], meters: [], transactions: [] });
  }

  const admin = req.admin!;
  const isSuper = admin.role === "SUPER_ADMIN" || !admin.region;
  const adminRegion = admin.region;
  const meterScope = regionScope(admin);
  const customerScope =
    isSuper || !adminRegion ? {} : { meters: { some: { region: adminRegion } } };
  const insensitive = { mode: "insensitive" as const };

  const [customers, meters, transactions] = await Promise.all([
    prisma.customer.findMany({
      where: {
        AND: [
          customerScope,
          {
            OR: [
              { firstName: { contains: q, ...insensitive } },
              { lastName: { contains: q, ...insensitive } },
              { phone: { contains: q } },
              { nationalId: { contains: q } },
              { district: { contains: q, ...insensitive } },
            ],
          },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        district: true,
      },
      take: 5,
    }),

    prisma.meter.findMany({
      where: {
        AND: [
          meterScope,
          {
            OR: [
              { meterNumber: { contains: q } },
              { accountNumber: { contains: q } },
              { customerName: { contains: q, ...insensitive } },
            ],
          },
        ],
      },
      select: {
        id: true,
        meterNumber: true,
        customerName: true,
        region: true,
        status: true,
      },
      take: 5,
    }),

    prisma.transaction.findMany({
      where: {
        AND: [
          isSuper || !adminRegion ? {} : { meter: { region: adminRegion } },
          {
            OR: [
              { reference: { contains: q, ...insensitive } },
              { meter: { meterNumber: { contains: q } } },
            ],
          },
        ],
      },
      select: {
        id: true,
        reference: true,
        amountMWK: true,
        status: true,
        createdAt: true,
        meter: { select: { meterNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  res.json({ customers, meters, transactions });
});

export default router;
