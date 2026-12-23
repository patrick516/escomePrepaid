import type { CustomerWithMeters, Meter, TransactionWithMeter } from "shared";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export function getCustomers() {
  return request<CustomerWithMeters[]>("/api/customers");
}

export function getMeters() {
  return request<Meter[]>("/api/meters");
}

export function getTransactions() {
  return request<TransactionWithMeter[]>("/api/purchases");
}
