import { randomUUID } from "crypto";

// SANDBOX ONLY. Stands in for PayChangu's real /bills/validate and
// /bills/pay endpoints (biller: "escom") until production credentials
// exist. The token returned here is random and will never work on a
// real meter. Swap these two functions for real HTTP calls later —
// nothing that calls this file needs to change.

const KNOWN_TEST_METERS = new Set(["1234567890", "9876543210", "1111222233"]);

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ValidateResult {
  valid: boolean;
  customerName: string | null;
  message: string;
}

export async function validateMeter(meterNumber: string): Promise<ValidateResult> {
  await delay(400); // pretend network latency
  const isKnown = KNOWN_TEST_METERS.has(meterNumber);
  return {
    valid: isKnown,
    customerName: isKnown ? "Sandbox Test Customer" : null,
    message: isKnown ? "Meter is active" : "Meter number not recognized",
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
  await delay(800);
  const isKnown = KNOWN_TEST_METERS.has(meterNumber);
  if (!isKnown) {
    return { status: "failed", reason: "Unknown or unregistered meter number" };
  }

  // 20 random digits — not a real STS token, display purposes only.
  const token = Array.from({ length: 20 }, () =>
    Math.floor(Math.random() * 10)
  ).join("");

  // Rough placeholder tariff — replace with real tariff logic later.
  const units = (amountMWK / 350).toFixed(2);

  return { status: "success", reference: `SBX-${randomUUID()}`, token, units };
}
