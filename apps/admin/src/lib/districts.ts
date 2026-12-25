import type { Region } from "shared";
import { DISTRICTS_BY_REGION } from "./escom";

/** All 28 Malawi districts flattened (for edit dropdowns). */
export const ALL_DISTRICTS: string[] = (
  Object.values(DISTRICTS_BY_REGION) as string[][]
).flat();

export const REGIONS: Region[] = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"];
