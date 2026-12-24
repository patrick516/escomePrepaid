import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, regionScope, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/meters — all meters, scoped to the admin's region unless SUPER_ADMIN
router.get("/", async (req: AuthedRequest, res) => {
  const meters = await prisma.meter.findMany({
    where: regionScope(req.admin),
    orderBy: { provisionedAt: "desc" },
  });
  res.json(meters);
});

// POST /api/admin/meters/provision — a REGION_ADMIN may only provision
// within their own assigned region; a SUPER_ADMIN may provision anywhere.
router.post("/provision", async (req: AuthedRequest, res) => {
  const { meterNumber, customerName, region, accountNumber, krn } = req.body;

  if (!meterNumber || !customerName || !region) {
    return res.status(400).json({ error: "meterNumber, customerName, and region are required" });
  }

  if (req.admin!.role === "REGION_ADMIN" && region !== req.admin!.region) {
    return res.status(403).json({ error: `You can only provision meters in ${req.admin!.region}` });
  }

  const existing = await prisma.meter.findUnique({ where: { meterNumber } });
  if (existing) {
    return res.status(409).json({ error: "A meter with this number is already provisioned" });
  }

  const meter = await prisma.meter.create({
    data: { meterNumber, customerName, region, accountNumber, krn: krn || "KRN2" },
  });

  res.status(201).json(meter);
});

export default router;
