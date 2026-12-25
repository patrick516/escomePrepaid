import { useCallback, useEffect, useState } from "react";
import type { Customer, Meter } from "shared";
import { formatNumber } from "shared";
import { getCustomers, UnauthorizedError, type Paged } from "../api";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./ui/table";
import { Pagination } from "./ui/pagination";
import { Input } from "./ui/input";
import { CustomerDetailDialog } from "./CustomerDetailDialog";
import { Eye, Search, Users } from "lucide-react";

type Row = Customer & { meters: Meter[] };

const PAGE_SIZE = 10;

export function CustomersTable({
  openCustomerId,
  onClosed,
  onSessionExpired,
}: {
  /** Set by a global-search pick; parent remounts us with a key so the
   *  dialog opens from initial state (no setState-in-effect). */
  openCustomerId?: string | null;
  onClosed?: () => void;
  onSessionExpired: () => void;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Row> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(openCustomerId ?? null);

  const load = useCallback(() => {
    getCustomers({ q, page, limit: PAGE_SIZE })
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err instanceof Error ? err.message : "Could not load customers");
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
        <CardTitle>All Customers</CardTitle>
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
            placeholder="Search name, phone, ID or district…"
            className="pl-9"
            aria-label="Search customers"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {error && <p className="px-4 py-3 text-sm text-red-600">Error: {error}</p>}
        {loading && !data && (
          <p className="px-4 py-3 text-sm text-gray-500">Loading customers…</p>
        )}

        {data && data.items.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Users size={24} className="text-gray-300" />
            <p className="text-sm font-medium text-gray-600">
              {q ? `No customers match “${q}”` : "No customers yet."}
            </p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>First Name</TableHead>
                  <TableHead>Last Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Meters</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium text-gray-900">{c.firstName}</TableCell>
                    <TableCell className="font-medium text-gray-900">{c.lastName}</TableCell>
                    <TableCell className="font-mono text-xs">{c.phone}</TableCell>
                    <TableCell>{c.district ?? "—"}</TableCell>
                    <TableCell>{formatNumber(c.meters.length)}</TableCell>
                    <TableCell>{new Date(c.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <button
                        onClick={() => setDetailId(c.id)}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-escom-green/10 hover:text-escom-green"
                        aria-label={`View ${c.firstName} ${c.lastName}`}
                        title="View customer"
                      >
                        <Eye size={16} />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onChange={setPage}
            />
          </>
        )}
      </CardContent>

      <CustomerDetailDialog
        key={detailId ?? "closed"}
        customerId={detailId}
        onClose={closeDetail}
        onUpdated={load}
      />
    </Card>
  );
}
