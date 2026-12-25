import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// A customer has no region of their own, so scoping is done via their
// meters: a REGION_ADMIN sees only customers with a meter in their region.
function customerScope(admin: AuthedRequest["admin"]) {
  return admin!.role === "SUPER_ADMIN" || !admin!.region
    ? {}
    : { meters: { some: { region: admin!.region } } };
}

const customerSelect = {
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
  meters: true,
} as const;

// GET /api/admin/customers?q=&page=&limit=
router.get("/", async (req: AuthedRequest, res) => {
  const q = String(req.query.q ?? "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 10);

  const where = {
    AND: [
      customerScope(req.admin),
      q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" as const } },
              { lastName: { contains: q, mode: "insensitive" as const } },
              { phone: { contains: q } },
              { nationalId: { contains: q } },
              { district: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {},
    ],
  };

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      select: customerSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.json({ items: customers, total, page, limit });
});

// GET /api/admin/customers/:id — full profile + meters + recent transactions
router.get("/:id", async (req: AuthedRequest, res) => {
  const customer = await prisma.customer.findFirst({
    where: { id: String(req.params.id), ...customerScope(req.admin) },
    select: customerSelect,
  });
  if (!customer) {
    return res.status(404).json({ error: "Customer not found" });
  }

  const transactions = await prisma.transaction.findMany({
    where: { meter: { customerId: customer.id } },
    include: { meter: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  res.json({ ...customer, transactions });
});

// PUT /api/admin/customers/:id — edit profile fields
router.put("/:id", async (req: AuthedRequest, res) => {
  const existing = await prisma.customer.findFirst({
    where: { id: String(req.params.id), ...customerScope(req.admin) },
  });
  if (!existing) {
    return res.status(404).json({ error: "Customer not found" });
  }

  const b = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (typeof b.firstName === "string" && b.firstName.trim()) data.firstName = b.firstName.trim();
  if (typeof b.lastName === "string" && b.lastName.trim()) data.lastName = b.lastName.trim();
  if (typeof b.nationalId === "string") data.nationalId = b.nationalId.trim() || null;
  if (typeof b.district === "string") data.district = b.district.trim() || null;
  if (typeof b.address === "string") data.address = b.address.trim() || null;
  if (typeof b.tariffCode === "string") data.tariffCode = b.tariffCode.trim() || null;
  if (b.serviceCategory === null || typeof b.serviceCategory === "string") {
    data.serviceCategory = b.serviceCategory || null;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: "No valid fields to update" });
  }

  const customer = await prisma.customer.update({
    where: { id: existing.id },
    data,
    select: customerSelect,
  });

  // Keep the meter snapshot in sync with the new name.
  const fullName = `${customer.firstName} ${customer.lastName}`.trim();
  await prisma.meter.updateMany({
    where: { customerId: customer.id },
    data: { customerName: fullName },
  });

  res.json(customer);
});

export default router;
