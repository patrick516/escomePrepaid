import type {
  AdminSummary,
  AdminLoginResponse,
  AdminSetupInput,
  AppSettings,
  Customer,
  CustomerProfile,
  Meter,
  Region,
  KRN,
  ServiceCategory,
  SetupStatus,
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

/** True when no admin exists yet — portal shows the first-run register page. */
export function getSetupStatus(): Promise<SetupStatus> {
  return request<SetupStatus>("/api/auth/setup");
}

/** First-run registration: creates the first Super Admin and signs them in. */
export function setupFirstAdmin(input: AdminSetupInput): Promise<AdminLoginResponse> {
  return request<AdminLoginResponse>("/api/auth/setup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// --- Shared pagination shape returned by list endpoints ---
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PageQuery {
  q?: string;
  page?: number;
  limit?: number;
}

function qs(params: object): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// --- Customers ---
export function getCustomers(query: PageQuery = {}): Promise<Paged<Customer & { meters: Meter[] }>> {
  return request(`/api/admin/customers${qs(query)}`);
}

export function getCustomer(id: string): Promise<
  CustomerProfile & { transactions: TransactionWithMeter[] }
> {
  return request(`/api/admin/customers/${id}`);
}

export interface CustomerUpdate {
  firstName?: string;
  lastName?: string;
  nationalId?: string | null;
  district?: string | null;
  address?: string | null;
  serviceCategory?: ServiceCategory | null;
  tariffCode?: string | null;
}

export function updateCustomer(id: string, data: CustomerUpdate): Promise<Customer> {
  return request(`/api/admin/customers/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// --- Meters ---
export function getMeters(query: PageQuery = {}): Promise<Paged<Meter>> {
  return request(`/api/admin/meters${qs(query)}`);
}

export interface MeterDetail extends Meter {
  customer: Customer | null;
  transactions: TransactionWithMeter[];
}

export function getMeter(id: string): Promise<MeterDetail> {
  return request(`/api/admin/meters/${id}`);
}

export interface ProvisionCustomerInput {
  firstName: string;
  lastName: string;
  phone: string;
  nationalId?: string;
  district?: string;
  address?: string;
  serviceCategory?: ServiceCategory;
  tariffCode?: string;
}

export interface ProvisionMeterInput {
  meterNumber: string;
  region: Region;
  accountNumber?: string;
  krn?: KRN;
  tariffIndex?: string;
  sgc?: string;
  customer?: ProvisionCustomerInput;
}

export function provisionMeter(input: ProvisionMeterInput): Promise<Meter> {
  return request<Meter>("/api/admin/meters/provision", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// --- Transactions ---
export interface TransactionQuery extends PageQuery {
  status?: string;
  from?: string;
  to?: string;
}

export function getTransactions(
  query: TransactionQuery = {}
): Promise<Paged<TransactionWithMeter>> {
  return request(`/api/admin/transactions${qs(query)}`);
}

// --- Settings (vending mode) ---
export function getSettings(): Promise<AppSettings> {
  return request("/api/admin/settings");
}

export function setVendingMode(vendingMode: "SANDBOX" | "LIVE"): Promise<AppSettings> {
  return request("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify({ vendingMode }),
  });
}

// --- Dashboard stats ---
export interface DashboardStats {
  kpis: {
    customers: number;
    meters: number;
    transactions: number;
    revenue: number;
    failed: number;
  };
  monthlyRevenue: { month: string; revenue: number }[];
  cumulative: { month: string; cumulative: number }[];
  regionRevenue: { region: Region; revenue: number }[];
  regionCustomers: { region: Region; count: number }[];
  txnsPerDay: { day: string; count: number }[];
  statusBreakdown: { status: string; count: number }[];
}

export function getStats(query: { from?: string; to?: string } = {}): Promise<DashboardStats> {
  return request(`/api/admin/stats${qs(query)}`);
}

// --- Region overview (Settings cards) ---
export interface RegionSummary {
  region: Region;
  admins: AdminSummary[];
  meters: number;
  customers: number;
  revenue: number;
}

export function getRegions(): Promise<{ regions: RegionSummary[]; totalCustomers: number }> {
  return request("/api/admin/regions");
}

// --- Global search ---
export interface SearchResults {
  customers: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    district: string | null;
  }[];
  meters: {
    id: string;
    meterNumber: string;
    customerName: string;
    region: Region;
    status: string;
  }[];
  transactions: {
    id: string;
    reference: string;
    amountMWK: number;
    status: string;
    createdAt: string;
    meter: { meterNumber: string };
  }[];
}

export function globalSearch(q: string): Promise<SearchResults> {
  return request(`/api/admin/search${qs({ q })}`);
}

// --- Admin management (Super Admin only; credentials are never returned) ---
export function getAdmins(): Promise<AdminSummary[]> {
  return request<AdminSummary[]>("/api/admin/admins");
}

export interface CreateAdminResult extends AdminSummary {
  /** True when the invitation (link + default password) reached the mailbox. */
  emailSent: boolean;
  emailError?: string;
  /** Returned once so the Super Admin can pass it on if the email failed. */
  defaultPassword: string;
}

// The Super Admin supplies only email + region; the backend generates the
// default password and emails the invitation via Brevo.
export function createRegionAdmin(input: {
  email: string;
  region: Region;
}): Promise<CreateAdminResult> {
  return request<CreateAdminResult>("/api/admin/admins", {
    method: "POST",
    body: JSON.stringify({ ...input, role: "REGION_ADMIN" }),
  });
}

export function deleteAdmin(id: string): Promise<void> {
  return request<void>(`/api/admin/admins/${id}`, { method: "DELETE" });
}

// --- First-login password change for invited admins ---
export function changePassword(password: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}
