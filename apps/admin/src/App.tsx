import { useEffect, useState, useCallback } from "react";
import type { Admin, CustomerWithMeters, Meter, TransactionWithMeter } from "shared";
import { getCustomers, getMeters, getTransactions, UnauthorizedError } from "./api";
import {
  getAdmin,
  getToken,
  clearSession,
  getMustChangePassword,
  setMustChangePassword,
} from "./lib/auth";
import { LoginScreen } from "./components/LoginScreen";
import { ChangePasswordScreen } from "./components/ChangePasswordScreen";
import { Sidebar, type Tab } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { CustomersTable } from "./components/CustomersTable";
import { MetersPage } from "./components/meters/MetersPage";
import { TransactionsTable } from "./components/TransactionsTable";
import { AdminsPage } from "./components/AdminsPage";
import { Settings } from "./components/Settings";

const tabLabels: Record<Tab, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  meters: "Meters",
  transactions: "Transactions",
  admins: "Admins",
  settings: "Settings",
};

function App() {
  const [admin, setAdmin] = useState<Admin | null>(() =>
    getToken() ? getAdmin() : null
  );
  // Invited admins sign in with a generated default password and must set
  // their own before the portal unlocks.
  const [mustChange, setMustChange] = useState<boolean>(() => getMustChangePassword());
  const [tab, setTab] = useState<Tab>("dashboard");
  const [customers, setCustomers] = useState<CustomerWithMeters[]>([]);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [transactions, setTransactions] = useState<TransactionWithMeter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(() => {
    return Promise.all([getCustomers(), getMeters(), getTransactions()])
      .then(([c, m, t]) => {
        setCustomers(c);
        setMeters(m);
        setTransactions(t);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) {
          setAdmin(null);
          return;
        }
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // Don't load portal data until the invited admin has set their own password.
    if (admin && !mustChange) void loadAll();
  }, [admin, mustChange, loadAll]);

  const refreshMeters = useCallback(() => {
    getMeters()
      .then(setMeters)
      .catch((err) => {
        if (err instanceof UnauthorizedError) setAdmin(null);
        else setError(err.message);
      });
  }, []);

  function handleLogout() {
    clearSession();
    setAdmin(null);
    setMustChange(false);
    setTab("dashboard");
    setCustomers([]);
    setMeters([]);
    setTransactions([]);
  }

  if (!admin) {
    return (
      <LoginScreen
        onLoggedIn={(a, needsPasswordChange) => {
          setLoading(true);
          setMustChangePassword(needsPasswordChange);
          setMustChange(needsPasswordChange);
          setAdmin(a);
        }}
      />
    );
  }

  if (mustChange) {
    return (
      <ChangePasswordScreen
        token={getToken() ?? ""}
        admin={admin}
        onPasswordChanged={() => {
          setMustChangePassword(false);
          setMustChange(false);
          setLoading(true);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar tab={tab} onChange={setTab} admin={admin} onLogout={handleLogout} />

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
              {tab === "meters" && <MetersPage meters={meters} onRefresh={refreshMeters} />}
              {tab === "transactions" && <TransactionsTable transactions={transactions} />}
              {tab === "admins" && admin.role === "SUPER_ADMIN" && (
                <AdminsPage currentAdmin={admin} onSessionExpired={() => setAdmin(null)} />
              )}
              {tab === "settings" && <Settings />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
