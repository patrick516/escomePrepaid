import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/customers — a customer has no region of their own, so
// scoping here is done via their meters: a REGION_ADMIN sees only
// customers who have at least one meter in their region.
router.get("/", async (req: AuthedRequest, res) => {
  const admin = req.admin!;
  const customers = await prisma.customer.findMany({
    where:
      admin.role === "SUPER_ADMIN" || !admin.region
        ? undefined
        : { meters: { some: { region: admin.region } } },
    select: {
      id: true,
      name: true,
      phone: true,
      createdAt: true,
      meters: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(customers);
});

export default router;
