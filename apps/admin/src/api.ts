import type {
  CustomerWithMeters,
  AdminLoginResponse,
  Meter,
  Region,
  KRN,
  TransactionWithMeter,
} from "shared";
import { getToken, clearSession } from "./lib/auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export class UnauthorizedError extends Error {
  constructor(message = "Session expired. Please log in again.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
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
  // not "Session expired" (that made failed logins look like a logout).
  if (res.status === 401 && !path.includes("/auth/")) {
    clearSession();
    throw new UnauthorizedError();
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return body;
}

export function login(email: string, password: string): Promise<AdminLoginResponse> {
  return request<AdminLoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function getCustomers(): Promise<CustomerWithMeters[]> {
  return request<CustomerWithMeters[]>("/api/admin/customers");
}

export function getMeters(): Promise<Meter[]> {
  return request<Meter[]>("/api/admin/meters");
}

export function getTransactions(): Promise<TransactionWithMeter[]> {
  return request<TransactionWithMeter[]>("/api/admin/transactions");
}

export interface ProvisionMeterInput {
  meterNumber: string;
  customerName: string;
  region: Region;
  accountNumber?: string;
  krn?: KRN;
}

export function provisionMeter(input: ProvisionMeterInput): Promise<Meter> {
  return request<Meter>("/api/admin/meters/provision", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
