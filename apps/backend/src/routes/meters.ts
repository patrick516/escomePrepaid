import { Router } from "express";
import { prisma } from "../db";

const router = Router();

// GET /api/meters?customerId=... — list meters (admin: all, mobile: filtered)
router.get("/", async (req, res) => {
  const { customerId } = req.query;
  const meters = await prisma.meter.findMany({
    where: customerId ? { customerId: String(customerId) } : undefined,
    orderBy: { provisionedAt: "desc" },
  });
  res.json(meters);
});

// POST /api/meters/provision — ADMIN ONLY: ESCOM/admin registers a meter
// that exists, before any customer has an account for it.
router.post("/provision", async (req, res) => {
  const { meterNumber, customerName, region, accountNumber, krn } = req.body;

  if (!meterNumber || !customerName || !region) {
    return res.status(400).json({ error: "meterNumber, customerName, and region are required" });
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

// GET /api/meters/preview?meterNumber=... — PUBLIC: used by the mobile
// register screen to show the ESCOM record name before the account exists.
// Returns only what's needed to confirm the meter; never leaks other accounts.
router.get("/preview", async (req, res) => {
  const { meterNumber } = req.query;
  if (!meterNumber) {
    return res.status(400).json({ error: "meterNumber query param is required" });
  }

  const meter = await prisma.meter.findUnique({
    where: { meterNumber: String(meterNumber) },
  });

  if (!meter) {
    return res.status(404).json({ error: "This meter number is not recognised. Please confirm it with ESCOM." });
  }
  if (meter.status === "SUSPENDED") {
    return res.status(409).json({ error: "This meter is suspended. Please contact ESCOM." });
  }
  if (meter.customerId) {
    return res.status(409).json({ error: "This meter is already linked to an account" });
  }

  res.json({
    meterNumber: meter.meterNumber,
    customerName: meter.customerName,
    region: meter.region,
    accountNumber: meter.accountNumber,
  });
});

// POST /api/meters/claim — CUSTOMER: links an already-provisioned meter
// to their account. Does not create new meters.
router.post("/claim", async (req, res) => {
  const { meterNumber, customerId } = req.body;

  if (!meterNumber || !customerId) {
    return res.status(400).json({ error: "meterNumber and customerId are required" });
  }

  const meter = await prisma.meter.findUnique({ where: { meterNumber } });

  if (!meter) {
    return res.status(404).json({ error: "This meter number is not recognised. Please confirm it with ESCOM." });
  }

  if (meter.customerId && meter.customerId !== customerId) {
    return res.status(409).json({ error: "This meter is already linked to another account" });
  }

  if (meter.customerId === customerId) {
    return res.json(meter); // already claimed by this same customer — idempotent
  }

  const claimed = await prisma.meter.update({
    where: { id: meter.id },
    data: { customerId, claimedAt: new Date() },
  });

  res.json(claimed);
});

export default router;
