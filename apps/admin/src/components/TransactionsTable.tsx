import { useCallback, useEffect, useState } from "react";
import type { TransactionWithMeter } from "shared";
import { formatMWK, formatNumber } from "shared";
import { getTransactions, UnauthorizedError, type Paged } from "../api";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./ui/table";
import { Pagination } from "./ui/pagination";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Receipt, Search } from "lucide-react";

const PAGE_SIZE = 10;

const STATUS_VARIANT: Record<string, "success" | "failed" | "pending"> = {
  SUCCESS: "success",
  FAILED: "failed",
  PENDING: "pending",
};

export function TransactionsTable({
  openTransactionId,
  onSessionExpired,
}: {
  openTransactionId?: string | null;
  onSessionExpired: () => void;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<TransactionWithMeter> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getTransactions({
      q,
      status: status === "ALL" ? undefined : status,
      from: from || undefined,
      to: to ? `${to}T23:59:59` : undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err instanceof Error ? err.message : "Could not load transactions");
      })
      .finally(() => setLoading(false));
  }, [q, status, from, to, page, onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  // A search pick from the header scrolls to/highlights the transaction
  // (parent remounts us via key on each pick — DOM-only effect, no setState).
  useEffect(() => {
    if (!openTransactionId || !data) return;
    const idx = data.items.findIndex((t) => t.id === openTransactionId);
    if (idx >= 0) {
      const el = document.getElementById(`txn-${openTransactionId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [openTransactionId, data]);

  const hasFilters = q || status !== "ALL" || from || to;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>All Transactions</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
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
              placeholder="Reference or meter…"
              className="pl-9"
              aria-label="Search transactions"
            />
          </div>

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="SUCCESS">Success</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="w-38"
            aria-label="From date"
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="w-38"
            aria-label="To date"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {error && <p className="px-4 py-3 text-sm text-red-600">Error: {error}</p>}
        {loading && !data && (
          <p className="px-4 py-3 text-sm text-gray-500">Loading transactions…</p>
        )}

        {data && data.items.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Receipt size={24} className="text-gray-300" />
            <p className="text-sm font-medium text-gray-600">
              {hasFilters ? "No transactions match these filters." : "No transactions yet."}
            </p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Meter</TableHead>
                  <TableHead>Amount (MWK)</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((t) => (
                  <TableRow
                    key={t.id}
                    id={`txn-${t.id}`}
                    className={
                      openTransactionId === t.id ? "bg-escom-green/10 ring-1 ring-escom-green/30" : ""
                    }
                  >
                    <TableCell className="font-mono text-xs">{t.reference}</TableCell>
                    <TableCell className="font-mono">{t.meter.meterNumber}</TableCell>
                    <TableCell className="font-medium">{formatMWK(t.amountMWK)}</TableCell>
                    <TableCell>{formatNumber(t.units)}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[t.status] ?? "default"}>{t.status}</Badge>
                    </TableCell>
                    <TableCell>{new Date(t.createdAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={data.page} limit={data.limit} total={data.total} onChange={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
