import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../../db";
import { requireAuth, regionScope, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/meters — all meters, scoped to the admin's region unless SUPER_ADMIN
// Optional: ?q= search, ?page=&limit= pagination
router.get("/", async (req: AuthedRequest, res) => {
  const q = String(req.query.q ?? "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 10);

  const where = {
    AND: [
      regionScope(req.admin),
      q
        ? {
            OR: [
              { meterNumber: { contains: q } },
              { accountNumber: { contains: q } },
              { customerName: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {},
    ],
  };

  const [total, meters] = await Promise.all([
    prisma.meter.count({ where }),
    prisma.meter.findMany({
      where,
      orderBy: { provisionedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.json({ items: meters, total, page, limit });
});

// GET /api/admin/meters/:id — detail with linked customer + recent txns
router.get("/:id", async (req: AuthedRequest, res) => {
  const meter = await prisma.meter.findFirst({
    where: { id: String(req.params.id), ...regionScope(req.admin) },
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          nationalId: true,
          district: true,
          address: true,
          serviceCategory: true,
          tariffCode: true,
          createdAt: true,
        },
      },
    },
  });
  if (!meter) return res.status(404).json({ error: "Meter not found" });

  const transactions = await prisma.transaction.findMany({
    where: { meterId: meter.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  res.json({ ...meter, transactions });
});

// POST /api/admin/meters/provision — configure a meter + its customer,
// the way ESCOM does at intake. A REGION_ADMIN may only provision within
// their own assigned region; a SUPER_ADMIN may provision anywhere.
//
// Body: meter fields + optional `customer` object. If the customer phone
// already exists the meter is linked to them; otherwise a new customer is
// created from the supplied profile.
router.post("/provision", async (req: AuthedRequest, res) => {
  const {
    meterNumber,
    region,
    accountNumber,
    krn,
    tariffIndex,
    sgc,
    customerName,
    customer,
  } = req.body ?? {};

  if (!meterNumber || !region) {
    return res.status(400).json({ error: "meterNumber and region are required" });
  }

  if (req.admin!.role === "REGION_ADMIN" && region !== req.admin!.region) {
    return res.status(403).json({ error: `You can only provision meters in ${req.admin!.region}` });
  }

  const existing = await prisma.meter.findUnique({ where: { meterNumber } });
  if (existing) {
    return res.status(409).json({ error: "A meter with this number is already provisioned" });
  }

  // --- Customer: link by phone if known, else create from the profile ---
  let customerId: string | undefined;
  let resolvedName = String(customerName ?? "").trim();

  if (customer?.phone) {
    if (!/^\+265\d{9}$/.test(customer.phone)) {
      return res.status(400).json({ error: "Customer phone must be +265 followed by 9 digits" });
    }
    if (!customer.firstName || !customer.lastName) {
      return res.status(400).json({ error: "Customer firstName and lastName are required" });
    }

    resolvedName = `${customer.firstName} ${customer.lastName}`.trim();

    const found = await prisma.customer.findUnique({ where: { phone: customer.phone } });
    if (found) {
      customerId = found.id;
      // Refresh profile fields with what the admin entered.
      await prisma.customer.update({
        where: { id: found.id },
        data: {
          firstName: customer.firstName,
          lastName: customer.lastName,
          nationalId: customer.nationalId || null,
          district: customer.district || null,
          address: customer.address || null,
          serviceCategory: customer.serviceCategory || null,
          tariffCode: customer.tariffCode || null,
        },
      });
    } else {
      const created = await prisma.customer.create({
        data: {
          firstName: customer.firstName,
          lastName: customer.lastName,
          phone: customer.phone,
          nationalId: customer.nationalId || null,
          district: customer.district || null,
          address: customer.address || null,
          serviceCategory: customer.serviceCategory || null,
          tariffCode: customer.tariffCode || null,
          // No password yet — customer sets it during mobile registration.
          passwordHash: await bcrypt.hash(
            `escom-${Date.now()}-${Math.random().toString(36).slice(2)}`,
            10
          ),
        },
      });
      customerId = created.id;
    }
  }

  if (!resolvedName && !customerId) {
    return res.status(400).json({ error: "customerName or a customer object is required" });
  }

  const meter = await prisma.meter.create({
    data: {
      meterNumber,
      region,
      accountNumber: accountNumber || null,
      krn: krn || "KRN2",
      tariffIndex: tariffIndex || "01",
      sgc: sgc || null,
      customerName: resolvedName,
      customerId,
    },
  });

  res.status(201).json(meter);
});

export default router;
