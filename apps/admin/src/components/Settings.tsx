import { useCallback, useEffect, useState } from "react";
import type { Admin, VendingMode } from "shared";
import { formatMWK, formatNumber } from "shared";
import {
  getRegions,
  getSettings,
  setVendingMode,
  UnauthorizedError,
  type RegionSummary,
} from "../api";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ConfigureMeterDialog } from "./ConfigureMeterDialog";
import { TARIFF_CODES } from "../lib/escom";
import {
  ArrowRight,
  Gauge,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

const REGION_META: Record<string, { label: string; blurb: string }> = {
  CENTRAL: { label: "Central", blurb: "Lilongwe supply area" },
  NORTHERN: { label: "Northern", blurb: "Mzuzu supply area" },
  SOUTHERN: { label: "Southern", blurb: "Blantyre supply area" },
  EASTERN: { label: "Eastern", blurb: "Zomba office · no supply region" },
};

/**
 * Settings is the configuration hub: vending mode (wired to the backend),
 * per-region overview, and the ESCOM-style meter configuration flow.
 */
export function Settings({
  admin,
  onModeChanged,
  onSessionExpired,
}: {
  admin: Admin;
  onModeChanged: (mode: VendingMode) => void;
  onSessionExpired: () => void;
}) {
  const [mode, setMode] = useState<VendingMode | null>(null);
  const [regions, setRegions] = useState<RegionSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configureOpen, setConfigureOpen] = useState(false);

  const isSuper = admin.role === "SUPER_ADMIN";

  const load = useCallback(() => {
    Promise.all([getSettings(), getRegions()])
      .then(([s, r]) => {
        setMode(s.vendingMode);
        setRegions(r.regions);
        setError(null);
        // Region admins land on their own region automatically.
        if (!isSuper && admin.region) setSelected(admin.region);
        else if (r.regions.length > 0 && !selected) setSelected(r.regions[0].region);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuper, admin.region, onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleMode() {
    if (!mode) return;
    const next: VendingMode = mode === "SANDBOX" ? "LIVE" : "SANDBOX";
    const warning =
      next === "LIVE"
        ? "Switch to LIVE mode? Purchases will be rejected until the real ESCOM vending connection is active. Only the sandbox will stop working."
        : "Switch back to SANDBOX mode? Demo purchases will work again.";
    if (!window.confirm(warning)) return;

    setBusy(true);
    setError(null);
    try {
      const updated = await setVendingMode(next);
      setMode(updated.vendingMode);
      onModeChanged(updated.vendingMode);
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const active = regions.find((r) => r.region === selected) ?? null;
  // Region Admins only see their own region's card; Super Admins see all.
  const visibleRegions = isSuper
    ? regions
    : regions.filter((r) => r.region === admin.region);

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-600">Error: {error}</p>}

      {/* --- Vending mode (wired to backend) --- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap size={16} className="text-escom-gold" /> Vending Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">
            {mode === "LIVE" ? (
              <>
                <strong className="text-red-600">Live mode is on.</strong> Customer purchases are
                rejected until the real ESCOM vendor connection is switched on — no sandbox tokens
                are issued.
              </>
            ) : (
              <>
                Sandbox mode issues simulated STS tokens for demos and testing. Switching to Live
                blocks all purchases until the production ESCOM integration exists.
              </>
            )}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMode}
              disabled={busy || mode === null || !isSuper}
              aria-label="Toggle vending mode"
              className={`relative h-6 w-11 rounded-full transition-colors disabled:opacity-50 ${
                mode === "LIVE" ? "bg-escom-green" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  mode === "LIVE" ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
            <Badge variant={mode === "LIVE" ? "active" : "pending"}>
              {mode === "LIVE" ? "Live" : "Sandbox"}
            </Badge>
            {!isSuper && (
              <span className="text-xs text-gray-400">Only a Super Admin can change this</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* --- Regions --- */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MapPin size={16} className="text-escom-green" /> Regions
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={load} className="h-8 px-3 text-xs">
              <RefreshCw size={13} /> Refresh
            </Button>
            <Button onClick={() => setConfigureOpen(true)} className="h-8 px-3 text-xs">
              <Plus size={13} /> Configure Meter
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {visibleRegions.map((r) => (
              <button
                key={r.region}
                onClick={() => setSelected(r.region)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  selected === r.region
                    ? "border-escom-green bg-escom-green/5 shadow-sm ring-1 ring-escom-green"
                    : "border-gray-200 bg-white hover:border-escom-green/40 hover:bg-gray-50"
                }`}
              >
                <p className="text-sm font-bold text-gray-900">
                  {REGION_META[r.region]?.label ?? r.region}
                </p>
                <p className="text-[11px] text-gray-400">{REGION_META[r.region]?.blurb}</p>
                <div className="mt-3 space-y-1 text-xs text-gray-600">
                  <p className="flex items-center gap-1.5">
                    <Users size={12} className="text-escom-green" />
                    <strong>{formatNumber(r.customers)}</strong> customers
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Gauge size={12} className="text-escom-green" />
                    <strong>{formatNumber(r.meters)}</strong> meters
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Zap size={12} className="text-escom-gold" />
                    <strong>{formatMWK(r.revenue)}</strong>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-gray-400" />
                    <strong>{r.admins.length}</strong> admin{r.admins.length === 1 ? "" : "s"}
                  </p>
                </div>
              </button>
            ))}
            {regions.length === 0 && (
              <p className="col-span-full py-4 text-sm text-gray-500">Loading regions…</p>
            )}
          </div>

          {/* Region detail */}
          {active && (
            <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-gray-900">
                  {REGION_META[active.region]?.label ?? active.region} Region
                </h4>
                <span className="text-xs text-gray-500">
                  {formatNumber(active.customers)} customers · {formatNumber(active.meters)}{" "}
                  meters · {formatMWK(active.revenue)} revenue
                </span>
              </div>

              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Admins
              </p>
              {active.admins.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No admins assigned — Super Admins cover this region.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {active.admins.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-gray-900">{a.email}</span>
                      <span className="flex items-center gap-2">
                        <Badge variant={a.role === "SUPER_ADMIN" ? "active" : "default"}>
                          {a.role === "SUPER_ADMIN" ? "Super Admin" : "Region Admin"}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {new Date(a.createdAt).toLocaleDateString()}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                <ArrowRight size={12} />
                Meters are configured from{" "}
                <button
                  onClick={() => setConfigureOpen(true)}
                  className="font-semibold text-escom-green underline-offset-2 hover:underline"
                >
                  Configure Meter
                </button>{" "}
                — this page keeps a full record of who is in each region.
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* --- Tariff reference (real MERA rates) --- */}
      <Card>
        <CardHeader>
          <CardTitle>Tariff Codes (MERA-approved, Feb 2025)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-6 py-2">Code</th>
                <th className="px-6 py-2">Description</th>
                <th className="px-6 py-2">Rate</th>
              </tr>
            </thead>
            <tbody>
              {TARIFF_CODES.map((t) => (
                <tr key={t.code} className="border-b border-gray-50 last:border-0">
                  <td className="px-6 py-2 font-mono font-semibold text-escom-green">{t.code}</td>
                  <td className="px-6 py-2 text-gray-700">{t.label}</td>
                  <td className="px-6 py-2 text-gray-500">{t.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* --- KRN explainer --- */}
      <Card>
        <CardHeader>
          <CardTitle>Key Revision Number (KRN)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p>
            KRN identifies which version of a meter's cryptographic key is in use. ESCOM ran a
            national upgrade from KRN1 to KRN2 as part of its Token Identifier rollout; new meters
            are provisioned as KRN2 by default.
          </p>
          <p>
            A meter still showing KRN1 in this system should be flagged for an ESCOM key upgrade
            before relying on it for vending.
          </p>
        </CardContent>
      </Card>

      <ConfigureMeterDialog
        open={configureOpen}
        onClose={() => setConfigureOpen(false)}
        onProvisioned={load}
        admin={admin}
      />
    </div>
  );
}
