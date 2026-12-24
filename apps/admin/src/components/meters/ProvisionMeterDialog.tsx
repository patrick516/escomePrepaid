import { useState } from "react";
import type { Region, KRN } from "shared";
import { provisionMeter } from "../../api";
import { Dialog } from "../ui/dialog";
import { Label, Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Button } from "../ui/button";

const REGIONS: Region[] = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"];
const KRNS: KRN[] = ["KRN1", "KRN2"];

export function ProvisionMeterDialog({
  open,
  onClose,
  onProvisioned,
}: {
  open: boolean;
  onClose: () => void;
  onProvisioned: () => void;
}) {
  const [meterNumber, setMeterNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [region, setRegion] = useState<Region>("SOUTHERN");
  const [accountNumber, setAccountNumber] = useState("");
  const [krn, setKrn] = useState<KRN>("KRN2");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setMeterNumber("");
    setCustomerName("");
    setRegion("SOUTHERN");
    setAccountNumber("");
    setKrn("KRN2");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await provisionMeter({
        meterNumber,
        customerName,
        region,
        accountNumber: accountNumber || undefined,
        krn,
      });
      reset();
      onProvisioned();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Provision a Meter">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-gray-500">
          This registers a meter as ESCOM would before handing it to a customer. The customer
          later claims it in the app by entering just the meter number.
        </p>

        <div>
          <Label htmlFor="meterNumber">Meter Number</Label>
          <Input
            id="meterNumber"
            value={meterNumber}
            onChange={(e) => setMeterNumber(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="customerName">Customer Name (as on ESCOM record)</Label>
          <Input
            id="customerName"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="region">Region</Label>
          <Select value={region} onValueChange={(v) => setRegion(v as Region)}>
            <SelectTrigger id="region" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="accountNumber">Account Number (optional)</Label>
          <Input
            id="accountNumber"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="krn">Key Revision Number</Label>
          <Select value={krn} onValueChange={(v) => setKrn(v as KRN)}>
            <SelectTrigger id="krn" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KRNS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Provisioning..." : "Provision Meter"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
