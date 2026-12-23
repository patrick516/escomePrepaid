import { cn } from "../../lib/utils";

type BadgeVariant = "success" | "failed" | "pending" | "active" | "suspended" | "default";

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  pending: "bg-amber-100 text-amber-800",
  active: "bg-green-100 text-green-800",
  suspended: "bg-gray-200 text-gray-700",
  default: "bg-gray-100 text-gray-700",
};

export function Badge({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant]
      )}
    >
      {children}
    </span>
  );
}
