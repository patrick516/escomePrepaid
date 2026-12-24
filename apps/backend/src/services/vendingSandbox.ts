import { randomUUID } from "crypto";

// SANDBOX ONLY. Stands in for PayChangu's real /bills/validate and
// /bills/pay endpoints (biller: "escom") until production credentials
// exist. The token returned here is random and will never work on a
// real meter. Swap these two functions for real HTTP calls later —
// nothing that calls this file needs to change.
//
// Meter existence is already validated by the routes (must be
// provisioned in our DB and claimed by this customer), so the sandbox
// assumes a real meter and just simulates the vending response.

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Demo-only: meter numbers starting with "000" simulate a vending
// failure so the FAILED transaction path can be shown in the UI.
function wouldFail(meterNumber: string): boolean {
  return meterNumber.startsWith("000");
}

export interface ValidateResult {
  valid: boolean;
  customerName: string | null;
  message: string;
}

export async function validateMeter(meterNumber: string): Promise<ValidateResult> {
  await delay(300);
  const fail = wouldFail(meterNumber);
  return {
    valid: !fail,
    customerName: fail ? null : "Sandbox Test Customer",
    message: fail ? "Meter is inactive with ESCOM" : "Meter is active",
  };
}

export interface PurchaseResult {
  status: "success" | "failed";
  reference?: string;
  token?: string;
  units?: string;
  reason?: string;
}

export async function buyElectricity(
  meterNumber: string,
  amountMWK: number
): Promise<PurchaseResult> {
  await delay(600); // pretend network latency to PayChangu/ESCOM

  if (wouldFail(meterNumber)) {
    return { status: "failed", reason: "Vending service temporarily unavailable" };
  }

  // 20 random digits — not a real STS token, display purposes only.
  const token = Array.from({ length: 20 }, () =>
    Math.floor(Math.random() * 10)
  ).join("");

  // Rough placeholder tariff — replace with real tariff logic later.
  const units = (amountMWK / 350).toFixed(2);

  return { status: "success", reference: `SBX-${randomUUID()}`, token, units };
}
