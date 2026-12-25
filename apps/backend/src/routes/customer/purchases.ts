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

// POST /api/customer/purchases — buy electricity for one of the customer's meters.
// phase2Demo: true runs the Phase-2 vision demo — automatic remote recharge,
// no token issued, balance credited immediately (clearly labelled in the UI).
router.post("/", async (req: CustomerAuthedRequest, res) => {
  const { meterId, amountMWK, phase2Demo } = req.body;

  if (!meterId || !amountMWK) {
    return res.status(400).json({ error: "meterId and amountMWK are required" });
  }

  const amount = Number(amountMWK);
  if (!Number.isFinite(amount) || amount < 500) {
    return res.status(400).json({ error: "Minimum purchase is MK 500" });
  }

  // LIVE mode gate: the real ESCOM vendor integration doesn't exist yet, so
  // instead of issuing sandbox tokens we honestly reject the purchase.
  const setting = await prisma.systemSetting.findUnique({ where: { id: "global" } });
  if (setting?.vendingMode === "LIVE") {
    return res.status(409).json({
      error:
        "Purchasing is temporarily unavailable — the system is in Live mode and the ESCOM vending connection is not yet active.",
    });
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
  const succeeded = result.status === "success";
  const isPhase2 = phase2Demo === true && succeeded;

  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.transaction.create({
      data: {
        meterId: meter.id,
        amountMWK: amount,
        units: result.units ?? "0",
        // Phase 2: no token is generated/shown — the meter recharges itself.
        token: isPhase2 ? null : result.token,
        reference: result.reference ?? `FAIL-${Date.now()}`,
        status: succeeded ? "SUCCESS" : "FAILED",
        failReason: result.reason,
        phase2Demo: isPhase2,
        redeemedAt: isPhase2 ? new Date() : null,
      },
    });

    if (isPhase2) {
      await tx.meter.update({
        where: { id: meter.id },
        data: { unitsBalance: { increment: Number(result.units ?? 0) } },
      });
    }

    return tx.transaction.findUnique({
      where: { id: created.id },
      include: { meter: true },
    });
  });

  res.status(succeeded ? 201 : 200).json(transaction);
});

// POST /api/customer/purchases/redeem — enter a 20-digit token to credit the
// meter's last-known units balance. This only updates OUR tracked balance; it
// never pushes anything to a real meter (the customer still types the token
// into their CIU — the app just records it for balance tracking).
router.post("/redeem", async (req: CustomerAuthedRequest, res) => {
  const token = String(req.body?.token ?? "").replace(/\D/g, "");
  if (token.length !== 20) {
    return res.status(400).json({ error: "Enter the full 20-digit token" });
  }

  const txn = await prisma.transaction.findFirst({
    where: {
      token,
      status: "SUCCESS",
      meter: { customerId: req.customer!.id },
    },
    include: { meter: true },
  });

  if (!txn) {
    return res.status(404).json({ error: "Token not found, or it does not belong to your account" });
  }
  if (txn.redeemedAt) {
    return res.status(409).json({ error: "This token has already been entered" });
  }

  // Atomic: only one redemption can win, then credit the balance.
  const meter = await prisma.$transaction(async (tx) => {
    const upd = await tx.transaction.updateMany({
      where: { id: txn.id, redeemedAt: null },
      data: { redeemedAt: new Date() },
    });
    if (upd.count === 0) return null;
    return tx.meter.update({
      where: { id: txn.meterId },
      data: { unitsBalance: { increment: Number(txn.units) } },
    });
  });

  if (!meter) {
    return res.status(409).json({ error: "This token has already been entered" });
  }

  res.json({ meter, transaction: { ...txn, redeemedAt: new Date().toISOString() } });
});

// DELETE /api/customer/purchases/:id — remove one transaction from the
// customer's own history. If the token had already been entered, the
// credited units are taken back off the meter's last-known balance so the
// two stay consistent.
router.delete("/:id", async (req: CustomerAuthedRequest, res) => {
  const raw = req.params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id) {
    return res.status(400).json({ error: "Transaction id is required" });
  }

  const txn = await prisma.transaction.findFirst({
    where: { id, meter: { customerId: req.customer!.id } },
  });
  if (!txn) {
    return res.status(404).json({ error: "Transaction not found" });
  }

  await prisma.$transaction(async (tx) => {
    if (txn.redeemedAt) {
      await tx.meter.update({
        where: { id: txn.meterId },
        data: { unitsBalance: { decrement: Number(txn.units) } },
      });
    }
    await tx.transaction.delete({ where: { id: txn.id } });
  });

  res.json({ ok: true });
});

export default router;
