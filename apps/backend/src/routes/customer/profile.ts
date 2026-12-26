import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../../db";
import { requireCustomerAuth, type CustomerAuthedRequest } from "../../middleware/customerAuth";
import { validatePin } from "../../lib/pin";

const router = Router();
router.use(requireCustomerAuth);

// GET /api/customer/profile — the signed-in customer's own profile.
// Used by the mobile Profile screen (avatar, details, settings).
router.get("/", async (req: CustomerAuthedRequest, res) => {
  const customer = await prisma.customer.findUnique({
    where: { id: req.customer!.id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      avatar: true,
      nationalId: true,
      district: true,
      address: true,
      serviceCategory: true,
      tariffCode: true,
      createdAt: true,
    },
  });
  if (!customer) {
    return res.status(404).json({ error: "Customer not found" });
  }

  const { firstName, lastName, ...rest } = customer;
  res.json({
    ...rest,
    name: `${firstName} ${lastName}`.trim(),
  });
});

// POST /api/customer/profile/avatar — set the profile picture.
// Body: { avatar } — a small base64 data URI (compressed on the device).
router.post("/avatar", async (req: CustomerAuthedRequest, res) => {
  const { avatar } = req.body ?? {};
  if (typeof avatar !== "string" || !avatar.startsWith("data:image/")) {
    return res.status(400).json({ error: "avatar must be a base64 image data URI" });
  }
  // ~300KB of base64 ≈ a 225KB photo — plenty for a cropped square avatar.
  if (avatar.length > 400_000) {
    return res.status(400).json({ error: "Image is too large — please pick a smaller photo" });
  }

  const updated = await prisma.customer.update({
    where: { id: req.customer!.id },
    data: { avatar },
    select: { avatar: true },
  });
  res.json({ avatar: updated.avatar });
});

// POST /api/customer/profile/change-pin — rotate the sign-in PIN.
// Body: { currentPin, newPin }
router.post("/change-pin", async (req: CustomerAuthedRequest, res) => {
  const currentPin = String(req.body?.currentPin ?? "");
  const newPin = String(req.body?.newPin ?? "");

  const pinError = validatePin(newPin);
  if (pinError) {
    return res.status(400).json({ error: pinError });
  }
  if (currentPin === newPin) {
    return res.status(400).json({ error: "New PIN must be different from the current one" });
  }

  const customer = await prisma.customer.findUnique({ where: { id: req.customer!.id } });
  if (!customer) {
    return res.status(404).json({ error: "Customer not found" });
  }

  const valid = await bcrypt.compare(currentPin, customer.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Current PIN is incorrect" });
  }

  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      passwordHash: await bcrypt.hash(newPin, 10),
      // Legacy accounts (created before activation tracking) become claimed
      // the first time they rotate their PIN.
      claimedAt: customer.claimedAt ?? new Date(),
    },
  });
  res.json({ ok: true });
});

export default router;
