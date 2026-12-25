import { useEffect, useRef, useState } from "react";
import { Search, Users, Gauge, Receipt, X } from "lucide-react";
import { globalSearch, type SearchResults } from "../api";
import type { Tab } from "./Sidebar";

const PLACEHOLDERS: Record<Tab, string> = {
  dashboard: "Search everything — customers, meters, transactions…",
  customers: "Search customers by name, phone, ID or district…",
  meters: "Search meters by number, account or customer…",
  transactions: "Search by reference or meter number…",
  admins: "Search everything — customers, meters, transactions…",
  settings: "Search everything — customers, meters, transactions…",
};

export type SearchPick =
  | { type: "customer"; id: string }
  | { type: "meter"; id: string }
  | { type: "transaction"; id: string };

/** Global header search: one input that finds customers, meters and
 *  transactions anywhere in the portal. Placeholder adapts to the tab. */
export function GlobalSearch({
  tab,
  onPick,
}: {
  tab: Tab;
  onPick: (pick: SearchPick) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);

  // Debounced search as the user types. Short queries clear results in the
  // change handler — no setState in the effect body.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    timer.current = setTimeout(() => {
      globalSearch(term)
        .then((r) => {
          setResults(r);
          setActive(0);
          setOpen(true);
        })
        .catch(() => setResults(null));
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q]);

  // Close when clicking outside.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const picks: SearchPick[] = [
    ...(results?.customers ?? []).map((c) => ({ type: "customer" as const, id: c.id })),
    ...(results?.meters ?? []).map((m) => ({ type: "meter" as const, id: m.id })),
    ...(results?.transactions ?? []).map((t) => ({ type: "transaction" as const, id: t.id })),
  ];

  const total = picks.length;

  function choose(pick: SearchPick) {
    onPick(pick);
    setOpen(false);
    setQ("");
    setResults(null);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || total === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % total);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + total) % total);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(picks[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative w-full max-w-xl">
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        value={q}
        onChange={(e) => {
          const v = e.target.value;
          setQ(v);
          if (v.trim().length < 2) {
            setResults(null);
            setOpen(false);
          }
        }}
        onFocus={() => results && setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={PLACEHOLDERS[tab]}
        aria-label="Global search"
        className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:border-escom-green focus:bg-white focus:outline-none focus:ring-1 focus:ring-escom-green"
      />
      {q && (
        <button
          onClick={() => {
            setQ("");
            setResults(null);
            setOpen(false);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-600"
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}

      {open && results && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          {total === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-500">No matches for “{q.trim()}”</p>
          ) : (
            <div className="max-h-96 overflow-y-auto py-1">
              {results.customers.length > 0 && (
                <Group label="Customers">
                  {results.customers.map((c, i) => (
                    <Row
                      key={c.id}
                      active={active === i}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose({ type: "customer", id: c.id })}
                      icon={<Users size={14} />}
                      title={`${c.firstName} ${c.lastName}`}
                      subtitle={`${c.phone}${c.district ? ` · ${c.district}` : ""}`}
                    />
                  ))}
                </Group>
              )}
              {results.meters.length > 0 && (
                <Group label="Meters">
                  {results.meters.map((m, i) => {
                    const idx = results.customers.length + i;
                    return (
                      <Row
                        key={m.id}
                        active={active === idx}
                        onMouseEnter={() => setActive(idx)}
                        onClick={() => choose({ type: "meter", id: m.id })}
                        icon={<Gauge size={14} />}
                        title={m.meterNumber}
                        subtitle={`${m.customerName} · ${m.region}`}
                      />
                    );
                  })}
                </Group>
              )}
              {results.transactions.length > 0 && (
                <Group label="Transactions">
                  {results.transactions.map((t, i) => {
                    const idx = results.customers.length + results.meters.length + i;
                    return (
                      <Row
                        key={t.id}
                        active={active === idx}
                        onMouseEnter={() => setActive(idx)}
                        onClick={() => choose({ type: "transaction", id: t.id })}
                        icon={<Receipt size={14} />}
                        title={t.reference}
                        subtitle={`${t.meter.meterNumber} · ${t.status}`}
                      />
                    );
                  })}
                </Group>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      {children}
    </div>
  );
}

function Row({
  active,
  onMouseEnter,
  onClick,
  icon,
  title,
  subtitle,
}: {
  active: boolean;
  onMouseEnter: () => void;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2 text-left ${
        active ? "bg-escom-green/10" : "hover:bg-gray-50"
      }`}
    >
      <span className="text-escom-green">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-gray-900">{title}</span>
        <span className="block truncate text-xs text-gray-500">{subtitle}</span>
      </span>
    </button>
  );
}
