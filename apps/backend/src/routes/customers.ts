import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db";

const router = Router();

// GET /api/customers — list all customers (admin portal, protected at admin layer)
router.get("/", async (_req, res) => {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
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
      meters: true,
    },
  });
  res.json(customers);
});

// POST /api/customers — create a customer with password (admin-created accounts).
// Mobile self-registration goes through /api/auth/customer/register instead.
router.post("/", async (req, res) => {
  const { firstName, lastName, phone, password } = req.body;

  if (!firstName || !lastName || !phone || !password) {
    return res.status(400).json({ error: "firstName, lastName, phone, and password are required" });
  }
  if (!/^\+265\d{9}$/.test(phone)) {
    return res.status(400).json({ error: "Phone must be +265 followed by exactly 9 digits" });
  }

  const existing = await prisma.customer.findUnique({ where: { phone } });
  if (existing) {
    return res.status(409).json({ error: "A customer with this phone number already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const customer = await prisma.customer.create({
    data: { firstName, lastName, phone, passwordHash },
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
  });

  res.status(201).json(customer);
});

export default router;
