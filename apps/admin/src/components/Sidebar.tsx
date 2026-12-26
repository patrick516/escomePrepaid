import {
  LayoutDashboard,
  Users,
  Gauge,
  Receipt,
  Settings as SettingsIcon,
  LogOut,
  UserCog,
} from "lucide-react";
import type { Admin } from "shared";
import logo from "../assets/escom-logo.png";
import { cn } from "../lib/utils";

export type Tab = "dashboard" | "customers" | "meters" | "transactions" | "admins" | "settings";

const navItems: { id: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "meters", label: "Meters", icon: Gauge },
  { id: "transactions", label: "Transactions", icon: Receipt },
  { id: "admins", label: "Admins", icon: UserCog },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const roleLabel: Record<Admin["role"], string> = {
  SUPER_ADMIN: "Super Admin",
  REGION_ADMIN: "Region Admin",
};

export function Sidebar({
  tab,
  onChange,
  admin,
  onLogout,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
  admin: Admin;
  onLogout: () => void;
}) {
  return (
    <aside className="sticky top-0 z-20 flex h-screen w-64 shrink-0 flex-col overflow-y-auto bg-escom-green text-white">
      <div className="flex flex-col items-center gap-2 px-6 py-8 border-b border-white/10">
        <img src={logo} alt="ESCOM logo" className="h-16 w-16 object-contain" />
        <div className="text-center">
          <p className="font-semibold leading-tight">ESCOM Prepaid Admin</p>
          <p className="text-xs text-white/70 italic">Power All Day, Every Day</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems
          .filter(({ id }) => id !== "admins" || admin.role === "SUPER_ADMIN")
          .map(({ id, label, icon: Icon }) => (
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

      <div className="border-t border-white/10 px-4 py-4 space-y-3">
        <div className="px-2">
          <p className="truncate text-sm font-medium text-white">{admin.email}</p>
          <p className="text-xs text-white/60">
            {roleLabel[admin.role]}
            {admin.region ? ` · ${admin.region.charAt(0) + admin.region.slice(1).toLowerCase()}` : ""}
          </p>
        </div>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10"
        >
          <LogOut size={18} />
          Sign out
        </button>
        <p className="px-2 text-xs text-white/40">Prototype Phase · Sandbox mode</p>
      </div>
    </aside>
  );
}
