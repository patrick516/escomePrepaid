import { useEffect, useState } from "react";
import type { CustomerWithMeters, Meter, TransactionWithMeter } from "shared";
import { getCustomers, getMeters, getTransactions } from "./api";
import { Sidebar, type Tab } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { CustomersTable } from "./components/CustomersTable";
import { MetersTable } from "./components/MetersTable";
import { TransactionsTable } from "./components/TransactionsTable";

const tabLabels: Record<Tab, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  meters: "Meters",
  transactions: "Transactions",
};

function App() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [customers, setCustomers] = useState<CustomerWithMeters[]>([]);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [transactions, setTransactions] = useState<TransactionWithMeter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getCustomers(), getMeters(), getTransactions()])
      .then(([c, m, t]) => {
        setCustomers(c);
        setMeters(m);
        setTransactions(t);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar tab={tab} onChange={setTab} />

      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-8 py-5">
          <h1 className="text-xl font-bold text-gray-900">{tabLabels[tab]}</h1>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Sandbox mode
          </span>
        </header>

        <main className="p-8">
          {loading && <p className="text-gray-500">Loading...</p>}
          {error && <p className="text-red-600">Error: {error}</p>}

          {!loading && !error && (
            <>
              {tab === "dashboard" && (
                <Dashboard customers={customers} meters={meters} transactions={transactions} />
              )}
              {tab === "customers" && <CustomersTable customers={customers} />}
              {tab === "meters" && <MetersTable meters={meters} />}
              {tab === "transactions" && <TransactionsTable transactions={transactions} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
