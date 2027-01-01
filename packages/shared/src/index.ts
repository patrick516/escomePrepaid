export type MeterStatus = "ACTIVE" | "SUSPENDED";
export type TransactionStatus = "PENDING" | "SUCCESS" | "FAILED";
export type Region = "CENTRAL" | "NORTHERN" | "SOUTHERN" | "EASTERN";
export type KRN = "KRN1" | "KRN2";
export type AdminRole = "SUPER_ADMIN" | "REGION_ADMIN";
export type ServiceCategory =
  | "DOMESTIC"
  | "GENERAL"
  | "INDUSTRIAL"
  | "AGRICULTURE"
  | "ESSENTIAL";
export type VendingMode = "SANDBOX" | "LIVE";

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  nationalId: string | null;
  district: string | null;
  address: string | null;
  serviceCategory: ServiceCategory | null;
  tariffCode: string | null;
  createdAt: string;
}

export interface Meter {
  id: string;
  meterNumber: string;
  accountNumber: string | null;
  customerId: string | null;
  customerName: string;
  region: Region;
  krn: KRN;
  /** STS tariff index (00–99). */
  tariffIndex: string;
  /** STS supply group code. */
  sgc: string | null;
  status: MeterStatus;
  /** Last-known units credited (entered tokens / Phase-2). Not a live reading. */
  unitsBalance: number;
  provisionedAt: string;
  claimedAt: string | null;
}

export interface MeterLookup {
  meterNumber: string;
  customerName: string;
  region: Region;
  accountNumber: string | null;
  alreadyClaimed: boolean;
}

/**
 * Public meter preview shown during mobile registration. Only returned for
 * unclaimed meters; `profile` carries the ESCOM intake details captured at
 * provisioning (null when the admin didn't supply them).
 */
export interface MeterPreview {
  meterNumber: string;
  customerName: string;
  region: Region;
  accountNumber: string | null;
  krn: KRN;
  profile: {
    firstName: string;
    lastName: string;
    /** Phone on file, masked (e.g. +265991•••567) — identity hint only. */
    phoneMasked: string;
    district: string | null;
    address: string | null;
    serviceCategory: ServiceCategory | null;
    tariffCode: string | null;
  } | null;
}

/** The signed-in customer's own profile (mobile app settings). */
export interface CustomerMe {
  id: string;
  name: string;
  phone: string;
  avatar: string | null;
  nationalId: string | null;
  district: string | null;
  address: string | null;
  serviceCategory: ServiceCategory | null;
  tariffCode: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  meterId: string;
  amountMWK: number;
  units: string;
  token: string | null;
  reference: string;
  status: TransactionStatus;
  failReason: string | null;
  /** Set once the token has been entered (in-app or Phase-2 auto-recharge). */
  redeemedAt: string | null;
  /** Phase 2 demo: automatic remote recharge, no token shown (pending ESCOM). */
  phase2Demo: boolean;
  createdAt: string;
}

/**
 * Result of POST /api/customer/purchases/redeem.
 * - "redeemed": token was bought in the app; balance credited with its units.
 * - "external": token was bought elsewhere — call again with meterId (+ optional
 *   units) to record it.
 * - "recorded": external token recorded against the chosen meter.
 */
export type RedeemResult =
  | { status: "redeemed"; meter: Meter; transaction: TransactionWithMeter }
  | { status: "recorded"; meter: Meter; transaction: TransactionWithMeter }
  | { status: "external" };

export interface Admin {
  id: string;
  email: string;
  role: AdminRole;
  region: Region | null;
  // Profile — present for the first-run super admin; invited admins may
  // only have email until their account is completed.
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  location?: string | null;
  position?: string | null;
}

/** Admin list entry — credentials are never included. */
export interface AdminSummary {
  id: string;
  email: string;
  role: AdminRole;
  region: Region | null;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  location?: string | null;
  position?: string | null;
  createdAt: string;
}

export interface CustomerSession {
  id: string;
  name: string;
  phone: string;
}

/** Full customer profile (admin detail view). */
export interface CustomerProfile extends Customer {
  meters: Meter[];
}

/** Vending mode setting (singleton). */
export interface AppSettings {
  vendingMode: VendingMode;
}

/** True when no admin exists yet — the portal shows first-run registration. */
export interface SetupStatus {
  needsSetup: boolean;
}

/** First-run registration payload: the first user becomes SUPER_ADMIN. */
export interface AdminSetupInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  position: string;
  password: string;
}

export interface AdminLoginResponse {
  token: string;
  admin: Admin;
  /** Invited admins sign in with a generated default password first. */
  mustChangePassword: boolean;
}

export interface CustomerAuthResponse {
  token: string;
  customer: CustomerSession;
}

export interface CustomerWithMeters extends Customer {
  meters: Meter[];
}

export interface TransactionWithMeter extends Transaction {
  meter: Meter;
}

/** Group thousands with commas (en-US style): 3000 → "3,000". Accepts numbers or numeric strings. */
export function formatNumber(value: number | string): string {
  const n =
    typeof value === "number" ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(n)) return String(value ?? "");
  return n.toLocaleString("en-US");
}

/** Format a money input while typing: digits in, "3,000" out. */
export function formatAmountInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "";
  return Number(digits.replace(/^0+(?=\d)/, "")).toLocaleString("en-US");
}

/** MWK currency label: 5000 → "MK 5,000". */
export function formatMWK(value: number | string): string {
  return `MK ${formatNumber(value)}`;
}
