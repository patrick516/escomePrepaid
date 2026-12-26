import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db";
import { JWT_SECRET } from "../middleware/auth";

const router = Router();

// --- First-run setup (no seeded data) ---
// A fresh install has zero admin accounts. The first visitor to the portal
// registers here and becomes the Super Admin — the only account that can
// invite region admins. Once any admin exists this endpoint locks itself.
router.get("/setup", async (_req, res) => {
  const count = await prisma.admin.count();
  res.json({ needsSetup: count === 0 });
});

router.post("/setup", async (req, res) => {
  const firstName = String(req.body?.firstName ?? "").trim();
  const lastName = String(req.body?.lastName ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const phone = String(req.body?.phone ?? "").trim();
  const location = String(req.body?.location ?? "").trim();
  const position = String(req.body?.position ?? "").trim();
  const password = String(req.body?.password ?? "");

  if (!firstName || !lastName || !email || !phone || !location || !position || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (!/^\+?\d{7,15}$/.test(phone.replace(/[^\d+]/g, ""))) {
    return res.status(400).json({ error: "Enter a valid phone number" });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  // Advisory lock serializes concurrent bootstrap attempts — only one
  // first admin can ever be created, even if two tabs submit together.
  const admin = await prisma.$transaction(async (tx) => {
    // Wrapped so the void return of pg_advisory_xact_lock never reaches
    // Prisma's deserializer.
    await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(7721)) AS _lock`;
    if ((await tx.admin.count()) > 0) return null;
    return tx.admin.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        location,
        position,
        passwordHash: await bcrypt.hash(password, 10),
        role: "SUPER_ADMIN",
        mustChangePassword: false,
      },
    });
  });

  if (!admin) {
    return res.status(403).json({ error: "Setup has already been completed. Please sign in." });
  }

  const token = jwt.sign(
    { id: admin.id, role: admin.role, region: admin.region },
    JWT_SECRET,
    { expiresIn: "12h" }
  );

  res.status(201).json({
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      region: admin.region,
      firstName: admin.firstName,
      lastName: admin.lastName,
      phone: admin.phone,
      location: admin.location,
      position: admin.position,
    },
    mustChangePassword: false,
  });
});

// --- Admin login (web portal) ---
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = jwt.sign(
    { id: admin.id, role: admin.role, region: admin.region },
    JWT_SECRET,
    { expiresIn: "12h" }
  );

  res.json({
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      region: admin.region,
      firstName: admin.firstName,
      lastName: admin.lastName,
      phone: admin.phone,
      location: admin.location,
      position: admin.position,
    },
    // Invited admins get a generated default password and must set their own
    // the first time they sign in.
    mustChangePassword: admin.mustChangePassword,
  });
});

// --- Admin change password (web portal) ---
// Used right after an invited admin signs in with their default password.
router.post("/change-password", async (req, res) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid authorization header" });
  }

  let adminId: string;
  try {
    const payload = jwt.verify(header.slice("Bearer ".length), JWT_SECRET) as { id: string };
    adminId = payload.id;
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const password = String(req.body?.password ?? "");
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const admin = await prisma.admin.findUnique({ where: { id: adminId } });
  if (!admin) {
    return res.status(404).json({ error: "Admin not found" });
  }

  await prisma.admin.update({
    where: { id: admin.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      mustChangePassword: false,
    },
  });

  res.json({ ok: true });
});

// --- Customer register (mobile app) ---
// First-time flow: the customer enters their METER NUMBER (provisioned by
// admin on the web portal). We validate it, pull the name from ESCOM's
// record, then create the account and claim the meter in one step.
// Phone is only the login credential — not how you identify yourself.
router.post("/customer/register", async (req, res) => {
  const { meterNumber, phone, password } = req.body;

  if (!meterNumber || !phone || !password) {
    return res.status(400).json({ error: "meterNumber, phone, and password are required" });
  }

  if (String(password).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }
  if (!/^\+265\d{9}$/.test(phone)) {
    return res.status(400).json({ error: "Phone must be +265 followed by exactly 9 digits" });
  }

  // 1. Meter must exist and be provisioned by admin
  const meter = await prisma.meter.findUnique({ where: { meterNumber: String(meterNumber) } });
  if (!meter) {
    return res.status(404).json({ error: "This meter number is not recognised. Please confirm it with ESCOM." });
  }
  if (meter.status === "SUSPENDED") {
    return res.status(409).json({ error: "This meter is suspended. Please contact ESCOM." });
  }

  // 2. Meter must not already be linked to another account
  if (meter.customerId) {
    return res.status(409).json({ error: "This meter is already linked to another account" });
  }

  // 3. Phone must be unique
  const existing = await prisma.customer.findUnique({ where: { phone } });
  if (existing) {
    return res.status(409).json({ error: "This phone number is already registered. Tap Sign in instead." });
  }

  // 4. Create account — name comes from ESCOM's provisioned record, not typed by user
  const passwordHash = await bcrypt.hash(password, 10);
  const [firstName, ...rest] = meter.customerName.trim().split(/\s+/);
  const customer = await prisma.customer.create({
    data: {
      firstName: firstName || meter.customerName,
      lastName: rest.join(" "),
      phone,
      passwordHash,
    },
  });

  const displayName = `${customer.firstName} ${customer.lastName}`.trim();

  // 5. Claim the meter in the same flow
  await prisma.meter.update({
    where: { id: meter.id },
    data: { customerId: customer.id, claimedAt: new Date() },
  });

  const token = jwt.sign(
    { id: customer.id, name: displayName, phone: customer.phone },
    JWT_SECRET,
    { expiresIn: "30d" }
  );

  res.status(201).json({
    token,
    customer: { id: customer.id, name: displayName, phone: customer.phone },
  });
});

// --- Customer login (mobile app) ---
router.post("/customer/login", async (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ error: "phone and password are required" });
  }
  if (!/^\+265\d{9}$/.test(phone)) {
    return res.status(400).json({ error: "Phone must be +265 followed by exactly 9 digits" });
  }

  const customer = await prisma.customer.findUnique({ where: { phone } });
  if (!customer) {
    return res.status(401).json({ error: "Invalid phone number or password" });
  }

  const valid = await bcrypt.compare(password, customer.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid phone number or password" });
  }

  const displayName = `${customer.firstName} ${customer.lastName}`.trim();

  const token = jwt.sign(
    { id: customer.id, name: displayName, phone: customer.phone },
    JWT_SECRET,
    { expiresIn: "30d" }
  );

  res.json({
    token,
    customer: { id: customer.id, name: displayName, phone: customer.phone },
  });
});

export default router;
