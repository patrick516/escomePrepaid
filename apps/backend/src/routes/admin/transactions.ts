import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/transactions — scoped via the transaction's meter's region.
router.get("/", async (req: AuthedRequest, res) => {
  const admin = req.admin!;
  const transactions = await prisma.transaction.findMany({
    where:
      admin.role === "SUPER_ADMIN" || !admin.region
        ? undefined
        : { meter: { region: admin.region } },
    include: { meter: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(transactions);
});

export default router;
