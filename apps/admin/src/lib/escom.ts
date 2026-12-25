import type { Region } from "shared";

/** Malawi's 28 districts, grouped by ESCOM supply region. */
export const DISTRICTS_BY_REGION: Record<Region, string[]> = {
  NORTHERN: [
    "Chitipa",
    "Karonga",
    "Likoma",
    "Mzimba",
    "Nkhata Bay",
    "Rumphi",
  ],
  CENTRAL: [
    "Dedza",
    "Dowa",
    "Kasungu",
    "Lilongwe",
    "Mchinji",
    "Nkhotakota",
    "Ntcheu",
    "Ntchisi",
    "Salima",
  ],
  SOUTHERN: [
    "Balaka",
    "Blantyre",
    "Chikwawa",
    "Chiradzulu",
    "Machinga",
    "Mangochi",
    "Mulanje",
    "Mwanza",
    "Nsanje",
    "Neno",
    "Phalombe",
    "Thyolo",
    "Zomba",
  ],
  EASTERN: [],
};

/** ESCOM tariff codes (MERA-approved, effective Feb 2025) with the rate
 *  shown as a hint so the admin picks the right one at intake. */
export const TARIFF_CODES: { code: string; label: string; rate: string }[] = [
  { code: "ET1", label: "Domestic prepaid, 1-phase", rate: "MK 71.35 first 50 kWh, then MK 109.05" },
  { code: "ET3", label: "Domestic prepaid, 3-phase", rate: "MK 154.85/kWh" },
  { code: "ET5", label: "General (commercial) prepaid, 1-phase", rate: "MK 226.20/kWh" },
  { code: "ET7", label: "General prepaid, 3-phase", rate: "MK 253.70/kWh" },
  { code: "ET9", label: "Maximum demand (industrial) LV", rate: "Time-of-use + demand charges" },
  { code: "ET10", label: "Maximum demand (industrial) MV", rate: "Time-of-use + demand charges" },
  { code: "ET11", label: "Essential service, prepaid 3-phase", rate: "MK 261.60/kWh" },
  { code: "ET12", label: "Special agriculture", rate: "MK 79.30/kWh standard" },
];

export const SERVICE_CATEGORIES: { value: string; label: string }[] = [
  { value: "DOMESTIC", label: "Domestic (residential)" },
  { value: "GENERAL", label: "General (commercial)" },
  { value: "INDUSTRIAL", label: "Industrial / maximum demand" },
  { value: "AGRICULTURE", label: "Special agriculture" },
  { value: "ESSENTIAL", label: "Essential service" },
];
