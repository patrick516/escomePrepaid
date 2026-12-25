import { useCallback, useEffect, useState } from "react";
import type { Meter } from "shared";
import { formatNumber } from "shared";
import { getMeters, UnauthorizedError, type Paged } from "../../api";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../ui/table";
import { Pagination } from "../ui/pagination";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { MeterDetailDialog } from "./MeterDetailDialog";
import { Eye, Gauge, Search } from "lucide-react";

const PAGE_SIZE = 10;

/** Read-only meter registry — configuration lives in Settings. */
export function MetersPage({
  openMeterId,
  onClosed,
  onSessionExpired,
}: {
  openMeterId?: string | null;
  onClosed?: () => void;
  onSessionExpired: () => void;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Meter> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(openMeterId ?? null);

  const load = useCallback(() => {
    getMeters({ q, page, limit: PAGE_SIZE })
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err instanceof Error ? err.message : "Could not load meters");
      })
      .finally(() => setLoading(false));
  }, [q, page, onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  const closeDetail = useCallback(() => {
    setDetailId(null);
    onClosed?.();
  }, [onClosed]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>All Provisioned Meters</CardTitle>
        <div className="relative w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search meter number, account or customer…"
            className="pl-9"
            aria-label="Search meters"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {error && <p className="px-4 py-3 text-sm text-red-600">Error: {error}</p>}
        {loading && !data && (
          <p className="px-4 py-3 text-sm text-gray-500">Loading meters…</p>
        )}

        {data && data.items.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Gauge size={24} className="text-gray-300" />
            <p className="text-sm font-medium text-gray-600">
              {q ? `No meters match “${q}”` : "No meters yet — configure one in Settings."}
            </p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Meter Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>Units (last known)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Provisioned</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono">{m.meterNumber}</TableCell>
                    <TableCell>{m.customerName || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="default">{m.region}</Badge>
                    </TableCell>
                    <TableCell className="font-medium text-escom-green">
                      {formatNumber(Number(m.unitsBalance))}
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.status === "ACTIVE" ? "active" : "suspended"}>
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(m.provisionedAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <button
                        onClick={() => setDetailId(m.id)}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-escom-green/10 hover:text-escom-green"
                        aria-label={`View meter ${m.meterNumber}`}
                        title="View meter"
                      >
                        <Eye size={16} />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={data.page} limit={data.limit} total={data.total} onChange={setPage} />
          </>
        )}
      </CardContent>

      <MeterDetailDialog
        key={detailId ?? "closed"}
        meterId={detailId}
        onClose={closeDetail}
      />
    </Card>
  );
}
