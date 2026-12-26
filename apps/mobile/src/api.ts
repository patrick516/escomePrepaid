import type {
  CustomerAuthResponse,
  Meter,
  MeterLookup,
  RedeemResult,
  TransactionWithMeter,
} from "shared";
import { getToken, clearSession } from "./lib/auth";

// EXPO_PUBLIC_* vars are inlined into the JS bundle at build/bundle time.
// - Local dev: falls back to the machine's LAN IP (set EXPO_PUBLIC_API_URL
//   in apps/mobile/.env to override).
// - EAS builds/OTA: the deployed URL is set via eas.json build profiles.
// Physical devices can't reach "localhost" — find your LAN IP with:
//   hostname -I | awk '{print $1}'
// Android emulator: 10.0.2.2 | iOS simulator: localhost
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.112:4000";

export class UnauthorizedError extends Error {
  constructor(message = "Session expired. Please log in again.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // 401 on a protected route = expired session.
  // 401 on /auth/ = wrong credentials — show the server's real message,
  // not "Session expired" (that was a bug: login failures looked like logout).
  if (res.status === 401 && !path.includes("/auth/")) {
    await clearSession();
    throw new UnauthorizedError();
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return body;
}

// --- Auth ---
/** Public: check a meter number against admin-provisioned records before registering. */
export function previewMeter(meterNumber: string): Promise<MeterLookup> {
  return request<MeterLookup>(
    `/api/meters/preview?meterNumber=${encodeURIComponent(meterNumber)}`
  );
}

/** First-time register: meter number (validated) + phone + password. Name comes from ESCOM record. */
export function register(meterNumber: string, phone: string, password: string): Promise<CustomerAuthResponse> {
  return request<CustomerAuthResponse>("/api/auth/customer/register", {
    method: "POST",
    body: JSON.stringify({ meterNumber, phone, password }),
  });
}

export function login(phone: string, password: string): Promise<CustomerAuthResponse> {
  return request<CustomerAuthResponse>("/api/auth/customer/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
  });
}

// --- Meters ---
export function getMyMeters(): Promise<Meter[]> {
  return request<Meter[]>("/api/customer/meters");
}

export function lookupMeter(meterNumber: string): Promise<MeterLookup> {
  return request<MeterLookup>(`/api/customer/meters/lookup?meterNumber=${encodeURIComponent(meterNumber)}`);
}

export function claimMeter(meterNumber: string): Promise<Meter> {
  return request<Meter>("/api/customer/meters/claim", {
    method: "POST",
    body: JSON.stringify({ meterNumber }),
  });
}

// --- Purchases ---
export function getMyTransactions(): Promise<TransactionWithMeter[]> {
  return request<TransactionWithMeter[]>("/api/customer/purchases");
}

export function buyElectricity(
  meterId: string,
  amountMWK: number
): Promise<TransactionWithMeter> {
  return request<TransactionWithMeter>("/api/customer/purchases", {
    method: "POST",
    body: JSON.stringify({ meterId, amountMWK }),
  });
}

/** Remove one of the customer's transactions from their history. */
export function deleteMyTransaction(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/customer/purchases/${id}`, {
    method: "DELETE",
  });
}

/** Enter a 20-digit token to credit the meter's last-known units balance. */
export function redeemToken(token: string): Promise<RedeemResult> {
  return request<RedeemResult>("/api/customer/purchases/redeem", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}
