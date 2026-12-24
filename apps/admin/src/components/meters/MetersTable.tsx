import type { Meter } from "shared";
import { formatNumber } from "shared";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../ui/table";
import { Badge } from "../ui/badge";

export function MetersTable({ meters }: { meters: Meter[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>All Provisioned Meters</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {meters.length === 0 ? (
          <p className="p-6 text-gray-500">No meters registered yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Meter Number</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Units (last known)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Provisioned</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {meters.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-gray-900">{m.meterNumber}</TableCell>
                  <TableCell>{m.customerName || "—"}</TableCell>
                  <TableCell className="font-medium text-escom-green">
                    {formatNumber(Number(m.unitsBalance))}
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.status === "ACTIVE" ? "active" : "suspended"}>{m.status}</Badge>
                  </TableCell>
                  <TableCell>{new Date(m.provisionedAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
