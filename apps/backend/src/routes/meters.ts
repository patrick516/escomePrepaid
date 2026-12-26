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
// register screen. Returns the ESCOM record for an UNCLAIMED meter so the
// customer can confirm it's theirs before creating their PIN. If admin
// provisioning already created a customer record, its intake details are
// included (phone masked) — but only until the account is activated.
// Never leaks anything for claimed accounts: those return 409.
function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 7)}•••${phone.slice(-3)}`;
}

router.get("/preview", async (req, res) => {
  const { meterNumber } = req.query;
  if (!meterNumber) {
    return res.status(400).json({ error: "meterNumber query param is required" });
  }

  const meter = await prisma.meter.findUnique({
    where: { meterNumber: String(meterNumber) },
    include: { customer: true },
  });

  if (!meter) {
    return res.status(404).json({ error: "This meter number is not recognised. Please confirm it with ESCOM." });
  }
  if (meter.status === "SUSPENDED") {
    return res.status(409).json({ error: "This meter is suspended. Please contact ESCOM." });
  }
  // Activated account — the meter is spoken for; sign in instead.
  if (meter.customer?.claimedAt) {
    return res.status(409).json({ error: "This meter is already linked to an account" });
  }

  const customer = meter.customer;
  res.json({
    meterNumber: meter.meterNumber,
    customerName: customer
      ? `${customer.firstName} ${customer.lastName}`.trim()
      : meter.customerName,
    region: meter.region,
    accountNumber: meter.accountNumber,
    krn: meter.krn,
    profile: customer
      ? {
          firstName: customer.firstName,
          lastName: customer.lastName,
          phoneMasked: maskPhone(customer.phone),
          district: customer.district,
          address: customer.address,
          serviceCategory: customer.serviceCategory,
          tariffCode: customer.tariffCode,
        }
      : null,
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
