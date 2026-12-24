import { cn } from "../../lib/utils";

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-escom-green focus:outline-none focus:ring-1 focus:ring-escom-green",
        className
      )}
      {...props}
    />
  );
}
