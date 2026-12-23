export type MeterStatus = "ACTIVE" | "SUSPENDED";
export type TransactionStatus = "PENDING" | "SUCCESS" | "FAILED";
export type Region = "CENTRAL" | "NORTHERN" | "SOUTHERN" | "EASTERN";
export type KRN = "KRN1" | "KRN2";

export interface Customer {
  id: string;
  name: string;
  phone: string;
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
  status: MeterStatus;
  provisionedAt: string;
  claimedAt: string | null;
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
  createdAt: string;
}

export interface CustomerWithMeters extends Customer {
  meters: Meter[];
}

export interface TransactionWithMeter extends Transaction {
  meter: Meter;
}
