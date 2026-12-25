import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/settings — vending mode (any authenticated admin may read)
router.get("/", async (_req, res) => {
  const setting = await prisma.systemSetting.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global" },
  });
  res.json({ vendingMode: setting.vendingMode });
});

// PUT /api/admin/settings — Super Admin only switches SANDBOX <-> LIVE.
// LIVE blocks sandbox vending until the real ESCOM vendor exists.
router.put("/", async (req: AuthedRequest, res) => {
  if (req.admin!.role !== "SUPER_ADMIN") {
    return res.status(403).json({ error: "Only a Super Admin can change the vending mode" });
  }

  const mode = String(req.body?.vendingMode ?? "");
  if (mode !== "SANDBOX" && mode !== "LIVE") {
    return res.status(400).json({ error: "vendingMode must be SANDBOX or LIVE" });
  }

  const setting = await prisma.systemSetting.upsert({
    where: { id: "global" },
    update: { vendingMode: mode as "SANDBOX" | "LIVE" },
    create: { id: "global", vendingMode: mode as "SANDBOX" | "LIVE" },
  });

  res.json({ vendingMode: setting.vendingMode });
});

export default router;
