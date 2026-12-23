import { Router } from "express";
import { prisma } from "../db";
import { buyElectricity } from "../services/vendingSandbox";

const router = Router();

// GET /api/purchases?meterId=... — transaction history
router.get("/", async (req, res) => {
  const { meterId } = req.query;
  const transactions = await prisma.transaction.findMany({
    where: meterId ? { meterId: String(meterId) } : undefined,
    include: { meter: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(transactions);
});

// POST /api/purchases — buy electricity for a claimed meter
router.post("/", async (req, res) => {
  const { meterId, amountMWK } = req.body;

  if (!meterId || !amountMWK) {
    return res.status(400).json({ error: "meterId and amountMWK are required" });
  }

  const meter = await prisma.meter.findUnique({ where: { id: meterId } });

  if (!meter) {
    return res.status(404).json({ error: "Meter not found" });
  }

  if (!meter.customerId) {
    return res.status(403).json({ error: "This meter has not been claimed by a customer account yet" });
  }

  const result = await buyElectricity(meter.meterNumber, amountMWK);

  const transaction = await prisma.transaction.create({
    data: {
      meterId: meter.id,
      amountMWK,
      units: result.units ?? "0",
      token: result.token,
      reference: result.reference ?? `FAIL-${Date.now()}`,
      status: result.status === "success" ? "SUCCESS" : "FAILED",
      failReason: result.reason,
    },
  });

  res.status(result.status === "success" ? 201 : 200).json(transaction);
});

export default router;
