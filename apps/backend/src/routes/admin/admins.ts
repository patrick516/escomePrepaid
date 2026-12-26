import { Router, type Response, type NextFunction } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";
import { generateDefaultPassword, sendAdminInvitation } from "../../services/email";

const router = Router();
router.use(requireAuth);

const REGIONS = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"] as const;

// Admin management is Super Admin only — a Region Admin manages data,
// not accounts. Their JWT never reaches these handlers' next() either.
function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.admin?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ error: "Super Admin access required" });
  }
  next();
}
router.use(requireSuperAdmin);

// Select list only — passwordHash is never returned by any admin-management route.
const adminSelect = {
  id: true,
  email: true,
  role: true,
  region: true,
  firstName: true,
  lastName: true,
  phone: true,
  location: true,
  position: true,
  createdAt: true,
} as const;

// GET /api/admin/admins — list all admin accounts
router.get("/", async (_req, res) => {
  const admins = await prisma.admin.findMany({
    select: adminSelect,
    orderBy: { createdAt: "asc" },
  });
  res.json(admins);
});

// POST /api/admin/admins — invite a Region Admin for one region.
// The Super Admin only enters the email + region: we generate a default
// password (letters + digits), create the account flagged to change it on
// first login, and email the credentials + portal link via Brevo.
router.post("/", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const region = String(req.body?.region ?? "");

  if (!email) {
    return res.status(400).json({ error: "email is required" });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (!(REGIONS as readonly string[]).includes(region)) {
    return res.status(400).json({ error: "A valid region is required" });
  }

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: "An admin with this email already exists" });
  }

  const defaultPassword = generateDefaultPassword();
  const created = await prisma.admin.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(defaultPassword, 10),
      role: "REGION_ADMIN",
      region: region as (typeof REGIONS)[number],
      mustChangePassword: true,
    },
    select: adminSelect,
  });

  const invite = await sendAdminInvitation({ to: email, password: defaultPassword, region });

  // The password only ever reaches the recipient's mailbox — it is never
  // returned to the portal. The invite is all-or-nothing: if the email
  // failed the account would be unusable, so roll it back and let the
  // Super Admin retry once Brevo is configured.
  if (!invite.sent) {
    await prisma.admin.delete({ where: { id: created.id } });
    return res.status(502).json({
      error: `Invitation email could not be sent${invite.error ? `: ${invite.error}` : ""}. No account was created — check the email configuration and try again.`,
    });
  }

  res.status(201).json(created);
});

// DELETE /api/admin/admins/:id — remove a Region Admin.
// Safety limits: you cannot delete your own account, and Super Admin
// accounts cannot be deleted through this API.
router.delete("/:id", async (req: AuthedRequest, res) => {
  const rawId = req.params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!id) {
    return res.status(400).json({ error: "Admin id is required" });
  }

  const target = await prisma.admin.findUnique({
    where: { id },
    select: { id: true, role: true, email: true },
  });
  if (!target) {
    return res.status(404).json({ error: "Admin not found" });
  }
  if (target.id === req.admin!.id) {
    return res.status(403).json({ error: "You cannot delete your own account" });
  }
  if (target.role === "SUPER_ADMIN") {
    return res.status(403).json({ error: "Super Admin accounts cannot be deleted" });
  }

  await prisma.admin.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
