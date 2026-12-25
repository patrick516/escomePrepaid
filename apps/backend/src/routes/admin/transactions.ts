import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/transactions — scoped via the transaction's meter's region.
// Filters: ?status=, ?from=, ?to=, ?q= (reference/meter), ?page=&limit=
router.get("/", async (req: AuthedRequest, res) => {
  const admin = req.admin!;
  const q = String(req.query.q ?? "").trim();
  const status = String(req.query.status ?? "").trim();
  const from = req.query.from ? new Date(String(req.query.from)) : null;
  const to = req.query.to ? new Date(String(req.query.to)) : null;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 10);

  const where = {
    AND: [
      admin.role === "SUPER_ADMIN" || !admin.region
        ? {}
        : { meter: { region: admin.region } },
      status && ["PENDING", "SUCCESS", "FAILED"].includes(status)
        ? { status: status as "PENDING" | "SUCCESS" | "FAILED" }
        : {},
      from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {},
      q
        ? {
            OR: [
              { reference: { contains: q, mode: "insensitive" as const } },
              { meter: { meterNumber: { contains: q } } },
            ],
          }
        : {},
    ],
  };

  const [total, transactions] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: { meter: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.json({ items: transactions, total, page, limit });
});

export default router;
