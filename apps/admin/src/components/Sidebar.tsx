import { LayoutDashboard, Users, Gauge, Receipt } from "lucide-react";
import logo from "../assets/escom-logo.png";
import { cn } from "../lib/utils";

export type Tab = "dashboard" | "customers" | "meters" | "transactions";

const navItems: { id: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "meters", label: "Meters", icon: Gauge },
  { id: "transactions", label: "Transactions", icon: Receipt },
];

export function Sidebar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <aside className="flex h-screen w-64 flex-col bg-escom-green text-white">
      <div className="flex flex-col items-center gap-2 px-6 py-8 border-b border-white/10">
        <img src={logo} alt="ESCOM logo" className="h-16 w-16 object-contain" />
        <div className="text-center">
          <p className="font-semibold leading-tight">ESCOM Prepaid Admin</p>
          <p className="text-xs text-white/70 italic">Power All Day, Every Day</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              tab === id
                ? "bg-escom-gold text-escom-green-dark"
                : "text-white/85 hover:bg-white/10"
            )}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>

      <div className="px-6 py-4 text-xs text-white/50 border-t border-white/10">
        Prototype Phase &middot; Sandbox mode
      </div>
    </aside>
  );
}
