import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, type AuthedRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/admin/stats?from=ISO&to=ISO — dashboard aggregates.
// Everything is scoped to the admin's region unless SUPER_ADMIN.
router.get("/", async (req: AuthedRequest, res) => {
  const admin = req.admin!;
  const isSuper = admin.role === "SUPER_ADMIN" || !admin.region;
  const regionFilter = isSuper ? {} : { meter: { region: admin.region! } };

  const from = req.query.from ? new Date(String(req.query.from)) : null;
  const to = req.query.to ? new Date(String(req.query.to)) : null;
  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: from } : {}),
          ...(to ? { lte: to } : {}),
        }
      : {};

  // Period filters drive the KPIs and "in this period" charts; the 12-month
  // trend charts always look at the full history (region-scoped only).
  const periodWhere = { AND: [regionFilter, { createdAt: dateFilter }] };
  const trendWhere = { AND: [regionFilter] };

  const [customers, meters, periodTxns, trendTxns] = await Promise.all([
    prisma.customer.count({
      where: isSuper ? {} : { meters: { some: { region: admin.region! } } },
    }),
    prisma.meter.count({ where: isSuper ? {} : { region: admin.region! } }),
    prisma.transaction.findMany({
      where: periodWhere,
      select: {
        amountMWK: true,
        status: true,
        createdAt: true,
        meter: { select: { region: true } },
      },
    }),
    prisma.transaction.findMany({
      where: trendWhere,
      select: { amountMWK: true, status: true, createdAt: true, meter: { select: { region: true } } },
    }),
  ]);

  const success = periodTxns.filter((t) => t.status === "SUCCESS");
  const trendSuccess = trendTxns.filter((t) => t.status === "SUCCESS");

  // --- KPIs (period-filtered) ---
  const kpis = {
    customers,
    meters,
    transactions: periodTxns.length,
    revenue: success.reduce((s, t) => s + Number(t.amountMWK), 0),
    failed: periodTxns.filter((t) => t.status === "FAILED").length,
  };

  // --- Revenue by month (last 12 buckets, ascending — full trend) ---
  const monthlyMap = new Map<string, number>();
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthlyMap.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, 0);
  }
  for (const t of trendSuccess) {
    const d = new Date(t.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyMap.has(key)) monthlyMap.set(key, monthlyMap.get(key)! + Number(t.amountMWK));
  }
  const monthlyRevenue = [...monthlyMap.entries()].map(([month, revenue]) => ({ month, revenue }));

  // --- Cumulative revenue trend ---
  let running = 0;
  const cumulative = monthlyRevenue.map((m) => {
    running += m.revenue;
    return { month: m.month, cumulative: running };
  });

  // --- Revenue by region (doughnut) ---
  const regionMap = new Map<string, number>();
  for (const r of ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"]) regionMap.set(r, 0);
  for (const t of success) {
    const r = t.meter.region;
    regionMap.set(r, (regionMap.get(r) ?? 0) + Number(t.amountMWK));
  }
  const regionRevenue = [...regionMap.entries()].map(([region, revenue]) => ({ region, revenue }));

  // --- Customers by region (bar) ---
  const custByRegion = await prisma.meter.groupBy({ by: ["region"], _count: true });
  const regionCustomers = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"].map((region) => ({
    region,
    count: custByRegion.find((c) => c.region === region)?._count ?? 0,
  }));

  // --- Transactions per day (last N days within range, bar chart) ---
  const dayMap = new Map<string, number>();
  const dayEnd = to ?? now;
  const dayStart = from ?? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13);
  for (
    let d = new Date(dayStart);
    d <= dayEnd;
    d.setDate(d.getDate() + 1)
  ) {
    dayMap.set(d.toISOString().slice(0, 10), 0);
  }
  for (const t of periodTxns) {
    const key = new Date(t.createdAt).toISOString().slice(0, 10);
    if (dayMap.has(key)) dayMap.set(key, dayMap.get(key)! + 1);
  }
  const txnsPerDay = [...dayMap.entries()].map(([day, count]) => ({ day, count }));

  // --- Status breakdown (doughnut) ---
  const pending = periodTxns.filter((t) => t.status === "PENDING").length;
  const statusBreakdown = [
    { status: "SUCCESS", count: success.length },
    { status: "FAILED", count: periodTxns.length - success.length - pending },
    { status: "PENDING", count: pending },
  ];

  res.json({
    kpis,
    monthlyRevenue,
    cumulative,
    regionRevenue,
    regionCustomers,
    txnsPerDay,
    statusBreakdown,
  });
});

export default router;
