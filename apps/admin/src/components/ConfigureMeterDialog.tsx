import { useState } from "react";
import type { Admin, KRN, Region, ServiceCategory } from "shared";
import { provisionMeter } from "../api";
import { DISTRICTS_BY_REGION, SERVICE_CATEGORIES, TARIFF_CODES } from "../lib/escom";
import { Dialog } from "./ui/dialog";
import { Label, Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Button } from "./ui/button";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const REGIONS: Region[] = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"];
const KRNS: KRN[] = ["KRN1", "KRN2"];
// STS tariff index: 00–99; 01 is the default domestic index.
const TARIFF_INDEXES = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-b border-gray-100 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-escom-green">
      {children}
    </p>
  );
}

/**
 * ESCOM-style meter configuration: the meter's STS identity on one side,
 * the customer's intake profile on the other — captured once, at provisioning.
 */
export function ConfigureMeterDialog({
  open,
  onClose,
  onProvisioned,
  admin,
}: {
  open: boolean;
  onClose: () => void;
  onProvisioned: () => void;
  admin: Admin;
}) {
  // A Region Admin can only provision in their assigned region — the field
  // is locked to it. Super Admins pick freely.
  const lockedRegion =
    admin.role === "REGION_ADMIN" && admin.region ? admin.region : null;

  // Meter fields
  const [meterNumber, setMeterNumber] = useState("");
  const [region, setRegion] = useState<Region>(lockedRegion ?? "SOUTHERN");
  const [accountNumber, setAccountNumber] = useState("");
  const [krn, setKrn] = useState<KRN>("KRN2");
  const [tariffIndex, setTariffIndex] = useState("01");
  const [sgc, setSgc] = useState("");

  // Customer fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory | "">("");
  const [tariffCode, setTariffCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const districts = DISTRICTS_BY_REGION[region] ?? [];
  const tariff = TARIFF_CODES.find((t) => t.code === tariffCode);

  function reset() {
    setMeterNumber("");
    setRegion(lockedRegion ?? "SOUTHERN");
    setAccountNumber("");
    setKrn("KRN2");
    setTariffIndex("01");
    setSgc("");
    setFirstName("");
    setLastName("");
    setPhone("");
    setNationalId("");
    setDistrict("");
    setAddress("");
    setServiceCategory("");
    setTariffCode("");
    setError(null);
    setDone(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (phone && !/^\+265\d{9}$/.test(phone)) {
      setError("Phone must be +265 followed by exactly 9 digits");
      return;
    }

    setSubmitting(true);
    try {
      await provisionMeter({
        meterNumber: meterNumber.trim(),
        region,
        accountNumber: accountNumber.trim() || undefined,
        krn,
        tariffIndex,
        sgc: sgc.trim() || undefined,
        customer: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          nationalId: nationalId.trim() || undefined,
          district: district || undefined,
          address: address.trim() || undefined,
          serviceCategory: (serviceCategory || undefined) as ServiceCategory | undefined,
          tariffCode: tariffCode || undefined,
        },
      });
      setDone(true);
      onProvisioned();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <Dialog open={open} onClose={handleClose} title="Meter configured">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-3">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-700" />
            <div className="text-sm">
              <p className="font-medium text-gray-900">Meter {meterNumber} is ready</p>
              <p className="mt-1 text-gray-600">
                {firstName} {lastName} can now claim it in the app with their meter number and
                phone ({phone || "no phone given"}).
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleClose}>Done</Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Configure Meter & Customer">
      <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
        <p className="pb-2 text-xs text-gray-500">
          This mirrors ESCOM's intake: the meter's STS identity is set once here, while the
          customer profile stays editable later from the Customers page.
        </p>

        <SectionTitle>Meter</SectionTitle>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="col-span-2">
            <Label htmlFor="mNumber">Meter Number *</Label>
            <Input
              id="mNumber"
              value={meterNumber}
              onChange={(e) => setMeterNumber(e.target.value)}
              placeholder="e.g. 5551112223"
              required
            />
          </div>
          <div>
            <Label htmlFor="mRegion">Region *</Label>
            <Select
              value={region}
              disabled={!!lockedRegion}
              onValueChange={(v) => {
                setRegion(v as Region);
                setDistrict("");
              }}
            >
              <SelectTrigger id="mRegion" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(lockedRegion ? [lockedRegion] : REGIONS).map((r) => (
                  <SelectItem key={r} value={r}>
                    {r.charAt(0) + r.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {lockedRegion && (
              <p className="mt-1 text-[11px] text-gray-500">
                Locked to your assigned region
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="mAccount">Account Number</Label>
            <Input
              id="mAccount"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="ESC-0000"
            />
          </div>
          <div>
            <Label htmlFor="mKrn">KRN *</Label>
            <Select value={krn} onValueChange={(v) => setKrn(v as KRN)}>
              <SelectTrigger id="mKrn" className="mt-1">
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
          <div>
            <Label htmlFor="mTi">Tariff Index (TI)</Label>
            <Select value={tariffIndex} onValueChange={setTariffIndex}>
              <SelectTrigger id="mTi" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TARIFF_INDEXES.map((ti) => (
                  <SelectItem key={ti} value={ti}>
                    {ti}
                    {ti === "01" ? " — default/domestic" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label htmlFor="mSgc">Supply Group Code (SGC)</Label>
            <Input
              id="mSgc"
              value={sgc}
              onChange={(e) => setSgc(e.target.value)}
              placeholder="6-digit geographic key, e.g. 123456"
              maxLength={6}
            />
          </div>
        </div>

        <SectionTitle>Customer</SectionTitle>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div>
            <Label htmlFor="cFirst">First Name *</Label>
            <Input
              id="cFirst"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="cLast">Last Name *</Label>
            <Input
              id="cLast"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="cPhone">Phone *</Label>
            <Input
              id="cPhone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+265991234567"
              required
            />
            <p className="mt-1 text-[11px] text-gray-500">Used to claim the meter in the app</p>
          </div>
          <div>
            <Label htmlFor="cId">National ID</Label>
            <Input
              id="cId"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="e.g. MZ123456789"
            />
          </div>
          <div>
            <Label htmlFor="cDistrict">District</Label>
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger id="cDistrict" className="mt-1">
                <SelectValue placeholder="Select district" />
              </SelectTrigger>
              <SelectContent>
                {districts.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    No districts listed
                  </SelectItem>
                ) : (
                  districts.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="cCat">Service Category</Label>
            <Select
              value={serviceCategory}
              onValueChange={(v) => setServiceCategory(v as ServiceCategory | "")}
            >
              <SelectTrigger id="cCat" className="mt-1">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {SERVICE_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label htmlFor="cAddress">Physical Address / Plot</Label>
            <Input
              id="cAddress"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Area, plot number"
            />
          </div>
          <div className="col-span-2">
            <Label htmlFor="cTariff">Tariff Code</Label>
            <Select value={tariffCode} onValueChange={setTariffCode}>
              <SelectTrigger id="cTariff" className="mt-1">
                <SelectValue placeholder="Select tariff (ET code)" />
              </SelectTrigger>
              <SelectContent>
                {TARIFF_CODES.map((t) => (
                  <SelectItem key={t.code} value={t.code}>
                    {t.code} — {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {tariff && (
              <p className="mt-1 text-[11px] text-gray-500">{tariff.rate}</p>
            )}
          </div>
        </div>

        {error && (
          <p className="flex items-center gap-2 pt-2 text-sm text-red-600">
            <AlertCircle size={14} />
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pb-2 pt-3">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Configuring..." : "Configure meter"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
