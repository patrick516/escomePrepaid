import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import customersRouter from "./routes/customers";
import metersRouter from "./routes/meters";
import purchasesRouter from "./routes/purchases";
import adminMetersRouter from "./routes/admin/meters";
import adminCustomersRouter from "./routes/admin/customers";
import adminTransactionsRouter from "./routes/admin/transactions";
import adminAdminsRouter from "./routes/admin/admins";
import adminSettingsRouter from "./routes/admin/settings";
import adminSearchRouter from "./routes/admin/search";
import adminStatsRouter from "./routes/admin/stats";
import adminRegionsRouter from "./routes/admin/regions";
import customerMetersRouter from "./routes/customer/meters";
import customerPurchasesRouter from "./routes/customer/purchases";

export const app = express();

app.use(cors());
app.use(express.json());

// Public / customer-facing (no auth required)
app.use("/api/auth", authRouter);
app.use("/api/customers", customersRouter);
app.use("/api/meters", metersRouter);
app.use("/api/purchases", purchasesRouter);

// Customer-only — mobile app, authenticated with customer JWT
app.use("/api/customer/meters", customerMetersRouter);
app.use("/api/customer/purchases", customerPurchasesRouter);

// Admin-only — every route here passes through requireAuth internally
app.use("/api/admin/meters", adminMetersRouter);
app.use("/api/admin/customers", adminCustomersRouter);
app.use("/api/admin/transactions", adminTransactionsRouter);
app.use("/api/admin/admins", adminAdminsRouter);
app.use("/api/admin/settings", adminSettingsRouter);
app.use("/api/admin/search", adminSearchRouter);
app.use("/api/admin/stats", adminStatsRouter);
app.use("/api/admin/regions", adminRegionsRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));
