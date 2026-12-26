import { useCallback, useEffect, useState } from "react";
import type { Admin, VendingMode } from "shared";
import { getSettings, getSetupStatus, UnauthorizedError } from "./api";
import {
  getAdmin,
  getToken,
  clearSession,
  getMustChangePassword,
  setMustChangePassword,
} from "./lib/auth";
import { LoginScreen } from "./components/LoginScreen";
import { RegisterScreen } from "./components/RegisterScreen";
import { ChangePasswordScreen } from "./components/ChangePasswordScreen";
import { Sidebar, type Tab } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { CustomersTable } from "./components/CustomersTable";
import { MetersPage } from "./components/meters/MetersPage";
import { TransactionsTable } from "./components/TransactionsTable";
import { AdminsPage } from "./components/AdminsPage";
import { Settings } from "./components/Settings";
import { GlobalSearch, type SearchPick } from "./components/GlobalSearch";

const tabLabels: Record<Tab, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  meters: "Meters",
  transactions: "Transactions",
  admins: "Admins",
  settings: "Settings",
};

/** What a global-search pick should open once we navigate to its tab. */
interface Focus {
  customerId?: string;
  meterId?: string;
  transactionId?: string;
}

function App() {
  const [admin, setAdmin] = useState<Admin | null>(() =>
    getToken() ? getAdmin() : null
  );
  // Invited admins sign in with a generated default password and must set
  // their own before the portal unlocks.
  const [mustChange, setMustChange] = useState<boolean>(() => getMustChangePassword());
  const [tab, setTab] = useState<Tab>("dashboard");
  const [vendingMode, setVendingMode] = useState<VendingMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Search picks: navigate to the tab, then open the detail view once.
  const [focus, setFocus] = useState<Focus>({});
  // First-run bootstrap: while the Admin table is empty, the portal shows
  // the register page (first account becomes Super Admin) instead of login.
  const [setup, setSetup] = useState<"loading" | "needed" | "ready">("loading");

  // Stable identity — pages keep it in useCallback deps (avoids refetch loops).
  const handleSessionExpired = useCallback(() => setAdmin(null), []);
  const clearFocus = useCallback(() => setFocus({}), []);

  // Ask the backend whether any admin exists yet.
  useEffect(() => {
    getSetupStatus()
      .then((s) => setSetup(s.needsSetup ? "needed" : "ready"))
      .catch(() => setSetup("ready"));
  }, []);

  // Load the real vending mode for the header badge.
  useEffect(() => {
    if (!admin || mustChange) return;
    getSettings()
      .then((s) => setVendingMode(s.vendingMode))
      .catch((err) => {
        if (err instanceof UnauthorizedError) setAdmin(null);
        else setError(err instanceof Error ? err.message : "Could not load settings");
      });
  }, [admin, mustChange]);

  function handleLogout() {
    clearSession();
    setAdmin(null);
    setMustChange(false);
    setTab("dashboard");
    setVendingMode(null);
    setFocus({});
  }

  function handleTabChange(next: Tab) {
    setTab(next);
    setFocus({});
  }

  function handleSearchPick(pick: SearchPick) {
    if (pick.type === "customer") {
      setFocus({ customerId: pick.id });
      setTab("customers");
    } else if (pick.type === "meter") {
      setFocus({ meterId: pick.id });
      setTab("meters");
    } else {
      setFocus({ transactionId: pick.id });
      setTab("transactions");
    }
  }

  // No admins exist yet → first-run registration (takes priority over login).
  if (setup === "needed") {
    return (
      <RegisterScreen
        onRegistered={(a) => {
          setError(null);
          setMustChangePassword(false);
          setMustChange(false);
          setAdmin(a);
          setSetup("ready");
        }}
      />
    );
  }

  if (setup === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-escom-green-dark">
        <p className="text-sm text-white/70">Loading…</p>
      </div>
    );
  }

  if (!admin) {
    return (
      <LoginScreen
        onLoggedIn={(a, needsPasswordChange) => {
          setError(null);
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
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar tab={tab} onChange={handleTabChange} admin={admin} onLogout={handleLogout} />

      <div className="flex-1">
        <header className="flex items-center gap-6 border-b border-gray-200 bg-white px-8 py-4">
          <h1 className="shrink-0 text-xl font-bold text-gray-900">{tabLabels[tab]}</h1>

          <div className="flex flex-1 justify-center">
            <GlobalSearch tab={tab} onPick={handleSearchPick} />
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
              vendingMode === "LIVE"
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {vendingMode === "LIVE" ? "Live mode" : "Sandbox mode"}
          </span>
        </header>

        <main className="p-8">
          {error && <p className="mb-4 text-red-600">Error: {error}</p>}

          {tab === "dashboard" && (
            <Dashboard
              isSuper={admin.role === "SUPER_ADMIN"}
              vendingMode={vendingMode}
              onSessionExpired={handleSessionExpired}
            />
          )}
          {tab === "customers" && (
            <CustomersTable
              key={focus.customerId ?? "customers"}
              openCustomerId={focus.customerId}
              onClosed={clearFocus}
              onSessionExpired={handleSessionExpired}
            />
          )}
          {tab === "meters" && (
            <MetersPage
              key={focus.meterId ?? "meters"}
              openMeterId={focus.meterId}
              onClosed={clearFocus}
              onSessionExpired={handleSessionExpired}
            />
          )}
          {tab === "transactions" && (
            <TransactionsTable
              key={focus.transactionId ?? "transactions"}
              openTransactionId={focus.transactionId}
              onSessionExpired={handleSessionExpired}
            />
          )}
          {tab === "admins" && admin.role === "SUPER_ADMIN" && (
            <AdminsPage currentAdmin={admin} onSessionExpired={handleSessionExpired} />
          )}
          {tab === "settings" && (
            <Settings
              admin={admin}
              onModeChanged={setVendingMode}
              onSessionExpired={handleSessionExpired}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
