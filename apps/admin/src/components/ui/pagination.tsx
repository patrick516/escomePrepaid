import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

/** Page controls shown under a table: "1–10 of 42" + prev/next. 10 per view. */
export function Pagination({
  page,
  limit,
  total,
  onChange,
}: {
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) {
    return (
      <p className="px-4 py-3 text-xs text-gray-500">
        {total} {total === 1 ? "record" : "records"}
      </p>
    );
  }

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
      <p className="text-xs text-gray-500">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="h-8 px-2 disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </Button>
        <span className="text-xs font-medium text-gray-700">
          {page} / {pages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className="h-8 px-2 disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
}
