import { useCallback, useEffect, useState } from "react";
import type { MeterDetail } from "../../api";
import { getMeter, UnauthorizedError } from "../../api";
import { formatMWK, formatNumber } from "shared";
import { Dialog } from "../ui/dialog";
import { Badge } from "../ui/badge";

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-0.5 text-sm text-gray-900">{value?.trim() ? value : "—"}</p>
    </div>
  );
}

/** Meter detail: STS config, linked customer profile, recent transactions. */
export function MeterDetailDialog({
  meterId,
  onClose,
}: {
  meterId: string | null;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<MeterDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!meterId) return;
    getMeter(meterId)
      .then(setDetail)
      .catch((err) => {
        if (err instanceof UnauthorizedError) onClose();
        else setError(err.message);
      });
  }, [meterId, onClose]);

  useEffect(() => {
    load();
  }, [load]);

  const c = detail?.customer;

  return (
    <Dialog
      open={!!meterId}
      onClose={onClose}
      title={detail ? `Meter ${detail.meterNumber}` : "Meter"}
    >
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!detail && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {detail && (
        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-mono text-lg font-bold text-gray-900">{detail.meterNumber}</p>
              <p className="text-sm text-gray-500">
                {detail.region} region · {detail.krn}
              </p>
            </div>
            <Badge variant={detail.status === "ACTIVE" ? "active" : "suspended"}>
              {detail.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-gray-50 p-4">
            <Field label="Account Number" value={detail.accountNumber} />
            <Field label="Tariff Index (TI)" value={detail.tariffIndex} />
            <Field label="Supply Group Code" value={detail.sgc} />
            <Field
              label="Units (last known)"
              value={`${formatNumber(Number(detail.unitsBalance))} units`}
            />
            <Field label="Provisioned" value={new Date(detail.provisionedAt).toLocaleDateString()} />
            <Field
              label="Claimed"
              value={detail.claimedAt ? new Date(detail.claimedAt).toLocaleDateString() : null}
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Customer
            </p>
            {c ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-gray-100 p-4">
                <div className="col-span-2">
                  <Field label="Full Name" value={`${c.firstName} ${c.lastName}`} />
                </div>
                <Field label="Phone" value={c.phone} />
                <Field label="National ID" value={c.nationalId} />
                <Field label="District" value={c.district} />
                <Field label="Tariff Code" value={c.tariffCode} />
                <div className="col-span-2">
                  <Field label="Address" value={c.address} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Not linked to a customer yet — they claim it during mobile registration.
              </p>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Recent transactions
            </p>
            {detail.transactions.length === 0 ? (
              <p className="text-sm text-gray-500">No transactions yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {detail.transactions.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-gray-500">{t.reference}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(t.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-gray-900">{formatMWK(t.amountMWK)}</span>
                      <Badge
                        variant={
                          t.status === "SUCCESS"
                            ? "success"
                            : t.status === "FAILED"
                              ? "failed"
                              : "pending"
                        }
                      >
                        {t.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
