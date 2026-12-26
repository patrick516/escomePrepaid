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
import customerProfileRouter from "./routes/customer/profile";

export const app = express();

// Browser origins allowed to call the API (comma-separated via CORS_ORIGINS).
// The deployed admin portal and local dev server are allowed by default.
// Requests without an Origin header (mobile app, curl) are always allowed.
const allowedOrigins = (
  process.env.CORS_ORIGINS ??
  "https://escom.63-186-175-123.sslip.io,http://localhost:5173"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
  })
);
app.use(express.json());

// Public / customer-facing (no auth required)
app.use("/api/auth", authRouter);
app.use("/api/customers", customersRouter);
app.use("/api/meters", metersRouter);
app.use("/api/purchases", purchasesRouter);

// Customer-only — mobile app, authenticated with customer JWT
app.use("/api/customer/meters", customerMetersRouter);
app.use("/api/customer/purchases", customerPurchasesRouter);
app.use("/api/customer/profile", customerProfileRouter);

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
