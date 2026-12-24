import { formatNumber, type TransactionWithMeter } from "shared";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./ui/table";
import { Badge } from "./ui/badge";

const statusVariant = {
  SUCCESS: "success",
  FAILED: "failed",
  PENDING: "pending",
} as const;

export function TransactionsTable({ transactions }: { transactions: TransactionWithMeter[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>All Transactions</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {transactions.length === 0 ? (
          <p className="p-6 text-gray-500">No transactions yet.</p>
        ) : (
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
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs text-gray-500">{t.reference}</TableCell>
                  <TableCell className="font-mono">{t.meter.meterNumber}</TableCell>
                  <TableCell>{formatNumber(t.amountMWK)}</TableCell>
                  <TableCell>{formatNumber(t.units)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[t.status]}>{t.status}</Badge>
                  </TableCell>
                  <TableCell>{new Date(t.createdAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
