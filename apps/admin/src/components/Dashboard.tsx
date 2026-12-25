import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { VendingMode } from "shared";
import { formatMWK, formatNumber } from "shared";
import { getStats, UnauthorizedError, type DashboardStats } from "../api";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Users, Gauge, Receipt, Wallet, AlertTriangle } from "lucide-react";

type Period = "today" | "month" | "year" | "all";

const PERIODS: { id: Period; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
  { id: "all", label: "All time" },
];

const REGION_LABEL: Record<string, string> = {
  CENTRAL: "Central",
  NORTHERN: "Northern",
  SOUTHERN: "Southern",
  EASTERN: "Eastern",
};

// ESCOM brand palette for charts.
const CHART_COLORS = ["#0b6b3a", "#f2a900", "#16a34a", "#063d22", "#86efac"];
const STATUS_COLORS: Record<string, string> = {
  SUCCESS: "#16a34a",
  FAILED: "#dc2626",
  PENDING: "#f59e0b",
};

function periodRange(period: Period): { from?: string; to?: string } {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "today") {
    return { from: startOfDay.toISOString(), to: now.toISOString() };
  }
  if (period === "month") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: startOfMonth.toISOString(), to: now.toISOString() };
  }
  if (period === "year") {
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    return { from: startOfYear.toISOString(), to: now.toISOString() };
  }
  return {};
}

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function monthLabel(key: string) {
  const [y, m] = key.split("-");
  return `${MONTH_ABBR[Number(m) - 1]} ${y.slice(2)}`;
}
function dayLabel(key: string) {
  const [, m, d] = key.split("-");
  return `${MONTH_ABBR[Number(m) - 1]} ${d}`;
}

function Tile({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-escom-green/10 p-2.5 text-escom-green">{icon}</span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-gray-400">
            {label}
          </p>
          <p className="truncate text-xl font-extrabold text-gray-900">{value}</p>
          {hint && <p className="truncate text-[11px] text-gray-400">{hint}</p>}
        </div>
      </div>
    </Card>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="border-b-0 pb-0">
        <CardTitle>{title}</CardTitle>
        {subtitle && <p className="mt-0.5 text-xs text-gray-400">{subtitle}</p>}
      </CardHeader>
      <CardContent className="pt-4">{children}</CardContent>
    </Card>
  );
}

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #e5e7eb",
  fontSize: 12,
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

export function Dashboard({
  isSuper,
  vendingMode,
  onSessionExpired,
}: {
  isSuper: boolean;
  vendingMode: VendingMode | null;
  onSessionExpired: () => void;
}) {
  const [period, setPeriod] = useState<Period>("today");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    getStats(periodRange(period))
      .then((s) => {
        setStats(s);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [period, onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = stats?.kpis;
  const hasData = stats && stats.kpis.transactions > 0;

  return (
    <div className="space-y-6">
      {/* Period filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPeriod(p.id);
                setLoading(true);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                period === p.id
                  ? "bg-escom-green text-white"
                  : "border border-gray-200 bg-white text-gray-700 hover:border-escom-green/40"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {vendingMode && (
          <Badge variant={vendingMode === "LIVE" ? "active" : "pending"}>
            {vendingMode === "LIVE" ? "Live mode" : "Sandbox mode"}
          </Badge>
        )}
      </div>

      {error && <p className="text-sm text-red-600">Error: {error}</p>}
      {loading && !stats && <p className="text-sm text-gray-500">Loading dashboard…</p>}

      {kpis && (
        <>
          {/* KPI tiles */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
            <Tile
              icon={<Users size={18} />}
              label="Customers"
              value={formatNumber(kpis.customers)}
            />
            <Tile
              icon={<Gauge size={18} />}
              label="Meters"
              value={formatNumber(kpis.meters)}
            />
            <Tile
              icon={<Receipt size={18} />}
              label="Transactions"
              value={formatNumber(kpis.transactions)}
              hint={kpis.failed > 0 ? `${kpis.failed} failed` : "in this period"}
            />
            <Tile
              icon={<Wallet size={18} />}
              label="Revenue"
              value={formatMWK(kpis.revenue)}
              hint="successful purchases"
            />
            <Tile
              icon={<AlertTriangle size={18} />}
              label="Failed"
              value={formatNumber(kpis.failed)}
              hint="in this period"
            />
          </div>

          {/* Row 1: revenue bars + cumulative trend */}
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="Monthly Revenue"
              subtitle="Last 12 months · successful purchases"
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.monthlyRevenue} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <XAxis
                      dataKey="month"
                      tickFormatter={monthLabel}
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip
                      formatter={(v) => [formatMWK(Number(v)), "Revenue"]}
                      labelFormatter={(l) => monthLabel(String(l))}
                      contentStyle={tooltipStyle}
                    />
                    <Bar dataKey="revenue" fill="#0b6b3a" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Cumulative Revenue" subtitle="Running total over 12 months">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.cumulative} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cumFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0b6b3a" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0b6b3a" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="month"
                      tickFormatter={monthLabel}
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip
                      formatter={(v) => [formatMWK(Number(v)), "Cumulative"]}
                      labelFormatter={(l) => monthLabel(String(l))}
                      contentStyle={tooltipStyle}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      stroke="#0b6b3a"
                      strokeWidth={2.5}
                      fill="url(#cumFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Row 2: region doughnut + region customers + status */}
          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard title="Revenue by Region" subtitle="Share of total revenue">
              <div className="h-64">
                {stats.regionRevenue.every((r) => r.revenue === 0) ? (
                  <p className="flex h-full items-center justify-center text-sm text-gray-400">
                    No revenue in this period
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.regionRevenue.filter((r) => r.revenue > 0)}
                        dataKey="revenue"
                        nameKey="region"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {stats.regionRevenue
                          .filter((r) => r.revenue > 0)
                          .map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                      </Pie>
                      <Tooltip
                        formatter={(v, _n, p) => [
                          formatMWK(Number(v)),
                          REGION_LABEL[String((p as { region?: string })?.region)] ?? "Region",
                        ]}
                        contentStyle={tooltipStyle}
                      />
                      <Legend
                        formatter={(value) => (
                          <span className="text-xs text-gray-600">
                            {REGION_LABEL[String(value)] ?? value}
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </ChartCard>

            <ChartCard
              title={isSuper ? "Meters by Region" : "Meters in Your Region"}
              subtitle="Where the meters are"
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.regionCustomers}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                  >
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="region"
                      tickFormatter={(v: string) => REGION_LABEL[v] ?? v}
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      axisLine={false}
                      tickLine={false}
                      width={70}
                    />
                    <Tooltip
                      formatter={(v) => [formatNumber(Number(v)), "Meters"]}
                      labelFormatter={(l) => REGION_LABEL[String(l)] ?? String(l)}
                      contentStyle={tooltipStyle}
                    />
                    <Bar dataKey="count" fill="#0b6b3a" radius={[0, 6, 6, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Transaction Status" subtitle="In this period">
              <div className="h-64">
                {hasData ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.statusBreakdown.filter((s) => s.count > 0)}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {stats.statusBreakdown
                          .filter((s) => s.count > 0)
                          .map((s) => (
                            <Cell key={s.status} fill={STATUS_COLORS[s.status] ?? "#9ca3af"} />
                          ))}
                      </Pie>
                      <Tooltip
                        formatter={(v, _n, p) => [
                          formatNumber(Number(v)),
                          String((p as { status?: string })?.status ?? ""),
                        ]}
                        contentStyle={tooltipStyle}
                      />
                      <Legend
                        formatter={(value) => (
                          <span className="text-xs text-gray-600">{String(value)}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="flex h-full items-center justify-center text-sm text-gray-400">
                    No transactions in this period
                  </p>
                )}
              </div>
            </ChartCard>
          </div>

          {/* Row 3: transactions per day */}
          <ChartCard
            title="Transactions per Day"
            subtitle={period === "today" ? "Today" : "In the selected period"}
          >
            <div className="h-56">
              {stats.txnsPerDay.some((d) => d.count > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.txnsPerDay} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <XAxis
                      dataKey="day"
                      tickFormatter={dayLabel}
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      width={32}
                    />
                    <Tooltip
                      formatter={(v) => [formatNumber(Number(v)), "Transactions"]}
                      labelFormatter={(l) => dayLabel(String(l))}
                      contentStyle={tooltipStyle}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#f2a900"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#f2a900", strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="flex h-full items-center justify-center text-sm text-gray-400">
                  No transactions in this period
                </p>
              )}
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
