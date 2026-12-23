import express from "express";
import cors from "cors";
import customersRouter from "./routes/customers";
import metersRouter from "./routes/meters";
import purchasesRouter from "./routes/purchases";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/customers", customersRouter);
app.use("/api/meters", metersRouter);
app.use("/api/purchases", purchasesRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));
