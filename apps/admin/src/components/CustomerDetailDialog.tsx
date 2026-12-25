import { useCallback, useEffect, useState } from "react";
import type { Customer, Meter, ServiceCategory, TransactionWithMeter } from "shared";
import { formatMWK, formatNumber } from "shared";
import { getCustomer, updateCustomer, UnauthorizedError, type CustomerUpdate } from "../api";
import { Dialog } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input, Label } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { SERVICE_CATEGORIES, TARIFF_CODES } from "../lib/escom";
import { ALL_DISTRICTS } from "../lib/districts";
import { AlertCircle, Pencil, Save, X } from "lucide-react";

type Detail = Customer & {
  meters: Meter[];
  transactions: TransactionWithMeter[];
};

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-0.5 text-sm text-gray-900">{value?.trim() ? value : "—"}</p>
    </div>
  );
}

const CAT_LABEL: Record<string, string> = Object.fromEntries(
  SERVICE_CATEGORIES.map((c) => [c.value, c.label])
);

/** Full customer profile: ESCOM intake fields, meters, recent purchases.
 *  Editable in place (PUT /api/admin/customers/:id). */
export function CustomerDetailDialog({
  customerId,
  onClose,
  onUpdated,
}: {
  customerId: string | null;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CustomerUpdate>({});

  const load = useCallback(() => {
    if (!customerId) return;
    getCustomer(customerId)
      .then((d) => {
        setDetail(d);
        setForm({
          firstName: d.firstName,
          lastName: d.lastName,
          nationalId: d.nationalId,
          district: d.district,
          address: d.address,
          serviceCategory: d.serviceCategory,
          tariffCode: d.tariffCode,
        });
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onClose();
        else setError(err.message);
      });
  }, [customerId, onClose]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!customerId) return;
    setSaving(true);
    setError(null);
    try {
      await updateCustomer(customerId, form);
      setEditing(false);
      load();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const fullName = detail ? `${detail.firstName} ${detail.lastName}` : "";

  return (
    <Dialog open={!!customerId} onClose={onClose} title={detail ? fullName : "Customer"}>
      {error && (
        <p className="mb-3 flex items-center gap-2 text-sm text-red-600">
          <AlertCircle size={14} />
          {error}
        </p>
      )}
      {!detail && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {detail && (
        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {/* Profile header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold text-gray-900">{fullName}</p>
              <p className="text-sm text-gray-500">{detail.phone}</p>
            </div>
            {!editing ? (
              <Button variant="secondary" onClick={() => setEditing(true)} className="h-8 px-3">
                <Pencil size={13} /> Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setEditing(false)}
                  className="h-8 px-3"
                >
                  <X size={13} /> Cancel
                </Button>
                <Button onClick={save} disabled={saving} className="h-8 px-3">
                  <Save size={13} /> {saving ? "Saving…" : "Save"}
                </Button>
              </div>
            )}
          </div>

          {/* Profile fields */}
          {editing ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>First Name</Label>
                <Input
                  value={form.firstName ?? ""}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  value={form.lastName ?? ""}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                />
              </div>
              <div>
                <Label>National ID</Label>
                <Input
                  value={form.nationalId ?? ""}
                  onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                />
              </div>
              <div>
                <Label>District</Label>
                <Select
                  value={form.district ?? "__none"}
                  onValueChange={(v) =>
                    setForm({ ...form, district: v === "__none" ? null : v })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {ALL_DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Address</Label>
                <Input
                  value={form.address ?? ""}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div>
                <Label>Service Category</Label>
                <Select
                  value={form.serviceCategory ?? "__none"}
                  onValueChange={(v) =>
                    setForm({
                      ...form,
                      serviceCategory: v === "__none" ? null : (v as ServiceCategory),
                    })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {SERVICE_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tariff Code</Label>
                <Select
                  value={form.tariffCode ?? "__none"}
                  onValueChange={(v) =>
                    setForm({ ...form, tariffCode: v === "__none" ? null : v })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select tariff" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {TARIFF_CODES.map((t) => (
                      <SelectItem key={t.code} value={t.code}>
                        {t.code} — {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-gray-50 p-4">
              <Field label="National ID" value={detail.nationalId} />
              <Field label="District" value={detail.district} />
              <Field
                label="Service Category"
                value={detail.serviceCategory ? CAT_LABEL[detail.serviceCategory] : null}
              />
              <Field label="Tariff Code" value={detail.tariffCode} />
              <div className="col-span-2">
                <Field label="Address" value={detail.address} />
              </div>
              <Field label="Customer since" value={new Date(detail.createdAt).toLocaleDateString()} />
              <Field label="Meters" value={String(detail.meters.length)} />
            </div>
          )}

          {/* Meters */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Meters
            </p>
            {detail.meters.length === 0 ? (
              <p className="text-sm text-gray-500">No meters linked yet.</p>
            ) : (
              <ul className="space-y-2">
                {detail.meters.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-gray-900">
                        {m.meterNumber}
                      </p>
                      <p className="text-xs text-gray-500">
                        {m.region} · {m.krn} · TI {m.tariffIndex}
                        {m.accountNumber ? ` · ${m.accountNumber}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-escom-green">
                        {formatNumber(Number(m.unitsBalance))} units
                      </p>
                      <Badge variant={m.status === "ACTIVE" ? "active" : "suspended"}>
                        {m.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent transactions */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Recent purchases
            </p>
            {detail.transactions.length === 0 ? (
              <p className="text-sm text-gray-500">No purchases yet.</p>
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
