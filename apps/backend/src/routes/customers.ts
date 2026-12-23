import { Router } from "express";
import { prisma } from "../db";

const router = Router();

// GET /api/customers — list all customers (admin portal)
router.get("/", async (_req, res) => {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { meters: true },
  });
  res.json(customers);
});

// POST /api/customers — create a customer
router.post("/", async (req, res) => {
  const { name, phone } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: "name and phone are required" });
  }

  const existing = await prisma.customer.findUnique({ where: { phone } });
  if (existing) {
    return res.status(409).json({ error: "A customer with this phone number already exists" });
  }

  const customer = await prisma.customer.create({ data: { name, phone } });
  res.status(201).json(customer);
});

export default router;
