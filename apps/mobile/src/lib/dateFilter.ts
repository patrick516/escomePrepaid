/** Shared date filtering for transaction lists (Home + History). */

export type DateFilterMode = "today" | "month" | "year" | "all";

export interface DateFilter {
  mode: DateFilterMode;
  /** Used by month/year modes (year: full year, month: 0–11). */
  year: number;
  month: number;
}

/** Default view: only today's activity. */
export function defaultDateFilter(): DateFilter {
  const now = new Date();
  return { mode: "today", year: now.getFullYear(), month: now.getMonth() };
}

/** Filter transactions client-side (list is already scoped to the customer). */
export function filterByDate<T extends { createdAt: string }>(
  items: T[],
  filter: DateFilter
): T[] {
  if (filter.mode === "all") return items;
  const now = new Date();
  return items.filter((t) => {
    const d = new Date(t.createdAt);
    if (filter.mode === "today") {
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }
    if (filter.mode === "year") return d.getFullYear() === filter.year;
    return d.getFullYear() === filter.year && d.getMonth() === filter.month;
  });
}

/** Distinct years present in the data, newest first — for the year chips. */
export function yearsIn<T extends { createdAt: string }>(items: T[]): number[] {
  const years = new Set<number>();
  for (const t of items) years.add(new Date(t.createdAt).getFullYear());
  if (years.size === 0) years.add(new Date().getFullYear());
  return [...years].sort((a, b) => b - a);
}

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
