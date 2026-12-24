import { Users, Gauge, Receipt, Wallet } from "lucide-react";
import { formatMWK, formatNumber, type CustomerWithMeters, type Meter, type TransactionWithMeter } from "shared";
import { Card, CardContent } from "./ui/card";

function Tile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  value: string | number;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-escom-green/10 text-escom-green">
          <Icon size={22} />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function Dashboard({
  customers,
  meters,
  transactions,
}: {
  customers: CustomerWithMeters[];
  meters: Meter[];
  transactions: TransactionWithMeter[];
}) {
  const today = new Date().toDateString();
  const todayTxns = transactions.filter((t) => new Date(t.createdAt).toDateString() === today);
  const todayValue = todayTxns
    .filter((t) => t.status === "SUCCESS")
    .reduce((sum, t) => sum + Number(t.amountMWK), 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Tile icon={Users} label="Total Customers" value={formatNumber(customers.length)} />
      <Tile icon={Gauge} label="Registered Meters" value={formatNumber(meters.length)} />
      <Tile icon={Receipt} label="Transactions Today" value={formatNumber(todayTxns.length)} />
      <Tile icon={Wallet} label="Value Processed Today" value={formatMWK(todayValue)} />
    </div>
  );
}
