import { Router } from "express";
import { prisma } from "../../db";
import { buyElectricity } from "../../services/vendingSandbox";
import { requireCustomerAuth, type CustomerAuthedRequest } from "../../middleware/customerAuth";

const router = Router();
router.use(requireCustomerAuth);

// GET /api/customer/purchases — purchase history across the customer's meters
router.get("/", async (req: CustomerAuthedRequest, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { meter: { customerId: req.customer!.id } },
    include: { meter: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(transactions);
});

// POST /api/customer/purchases — buy electricity for one of the customer's meters
router.post("/", async (req: CustomerAuthedRequest, res) => {
  const { meterId, amountMWK } = req.body;

  if (!meterId || !amountMWK) {
    return res.status(400).json({ error: "meterId and amountMWK are required" });
  }

  const amount = Number(amountMWK);
  if (!Number.isFinite(amount) || amount < 500) {
    return res.status(400).json({ error: "Minimum purchase is MK 500" });
  }

  const meter = await prisma.meter.findUnique({ where: { id: meterId } });

  if (!meter) {
    return res.status(404).json({ error: "Meter not found" });
  }

  // Ownership check — a customer can only buy for their own claimed meters
  if (meter.customerId !== req.customer!.id) {
    return res.status(403).json({ error: "You can only purchase for your own meters" });
  }

  const result = await buyElectricity(meter.meterNumber, amount);

  const transaction = await prisma.transaction.create({
    data: {
      meterId: meter.id,
      amountMWK: amount,
      units: result.units ?? "0",
      token: result.token,
      reference: result.reference ?? `FAIL-${Date.now()}`,
      status: result.status === "success" ? "SUCCESS" : "FAILED",
      failReason: result.reason,
    },
    include: { meter: true },
  });

  res.status(result.status === "success" ? 201 : 200).json(transaction);
});

export default router;
