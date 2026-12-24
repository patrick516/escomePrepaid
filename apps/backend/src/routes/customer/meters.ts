import { Router } from "express";
import { prisma } from "../../db";
import { requireCustomerAuth, type CustomerAuthedRequest } from "../../middleware/customerAuth";

const router = Router();
router.use(requireCustomerAuth);

// GET /api/customer/meters — the logged-in customer's claimed meters
router.get("/", async (req: CustomerAuthedRequest, res) => {
  const meters = await prisma.meter.findMany({
    where: { customerId: req.customer!.id },
    orderBy: { claimedAt: "desc" },
  });
  res.json(meters);
});

// GET /api/customer/meters/lookup?meterNumber=... — preview before claim.
// Returns the ESCOM-provisioned name if the meter exists and is unclaimed,
// or info about its current state, without linking anything yet.
router.get("/lookup", async (req: CustomerAuthedRequest, res) => {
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

  if (meter.customerId && meter.customerId !== req.customer!.id) {
    return res.status(409).json({ error: "This meter is already linked to another account" });
  }

  res.json({
    meterNumber: meter.meterNumber,
    customerName: meter.customerName,
    region: meter.region,
    accountNumber: meter.accountNumber,
    alreadyClaimed: meter.customerId === req.customer!.id,
  });
});

// POST /api/customer/meters/claim — link a provisioned meter to this customer
router.post("/claim", async (req: CustomerAuthedRequest, res) => {
  const { meterNumber } = req.body;
  if (!meterNumber) {
    return res.status(400).json({ error: "meterNumber is required" });
  }

  const meter = await prisma.meter.findUnique({ where: { meterNumber } });

  if (!meter) {
    return res.status(404).json({ error: "This meter number is not recognised. Please confirm it with ESCOM." });
  }

  if (meter.status === "SUSPENDED") {
    return res.status(409).json({ error: "This meter is suspended. Please contact ESCOM." });
  }

  if (meter.customerId && meter.customerId !== req.customer!.id) {
    return res.status(409).json({ error: "This meter is already linked to another account" });
  }

  if (meter.customerId === req.customer!.id) {
    return res.json(meter);
  }

  const claimed = await prisma.meter.update({
    where: { id: meter.id },
    data: { customerId: req.customer!.id, claimedAt: new Date() },
  });

  res.json(claimed);
});

export default router;
