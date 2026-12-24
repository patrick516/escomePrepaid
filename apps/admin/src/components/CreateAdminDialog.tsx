import { useState } from "react";
import type { Region } from "shared";
import { createRegionAdmin, type CreateAdminResult } from "../api";
import { Dialog } from "./ui/dialog";
import { Label, Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Button } from "./ui/button";
import { AlertCircle, CheckCircle2, Copy, Mail, MailWarning } from "lucide-react";

const REGIONS: Region[] = ["CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN"];

export function CreateAdminDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState<Region>("SOUTHERN");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateAdminResult | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    setEmail("");
    setRegion("SOUTHERN");
    setError(null);
    setResult(null);
    setCopied(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await createRegionAdmin({ email, region });
      setResult(created);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyPassword() {
    if (!result) return;
    await navigator.clipboard.writeText(result.defaultPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Success state: show the outcome of the invitation email + the default
  // password (so it can be passed on manually if the email didn't arrive).
  if (result) {
    return (
      <Dialog open={open} onClose={handleClose} title="Admin invited">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-3">
            {result.emailSent ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-700" />
            ) : (
              <MailWarning size={18} className="mt-0.5 shrink-0 text-amber-700" />
            )}
            <div className="text-sm">
              <p className="font-medium text-gray-900">
                {result.emailSent
                  ? `Invitation sent to ${result.email}`
                  : "Email could not be sent"}
              </p>
              <p className="mt-1 text-gray-600">
                {result.emailSent
                  ? "They received their login link and default password, and will be asked to change it on first sign-in."
                  : result.emailError
                    ? `Brevo error: ${result.emailError}. Share the default password with them manually.`
                    : "Share the default password with them manually."}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Default password</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-escom-green">
                  {result.defaultPassword}
                </p>
              </div>
              <Button type="button" variant="secondary" onClick={copyPassword}>
                {copied ? (
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={14} /> Copied
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Copy size={14} /> Copy
                  </span>
                )}
              </Button>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Email: {result.email} · Region:{" "}
              {result.region
                ? result.region.charAt(0) + result.region.slice(1).toLowerCase()
                : "—"}
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Invite a Region Admin">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-gray-500">
          A Region Admin can only see and manage customers, meters, and transactions in their
          own region. Super Admins keep full access across all regions. They sign in with an
          emailed default password and change it on first login.
        </p>

        <div>
          <Label htmlFor="adminEmail">Email</Label>
          <Input
            id="adminEmail"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="region-admin@tranptech.com"
            required
          />
          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
            <Mail size={12} /> Login link + default password are sent here
          </p>
        </div>

        <div>
          <Label htmlFor="adminRegion">Region</Label>
          <Select value={region} onValueChange={(v) => setRegion(v as Region)}>
            <SelectTrigger id="adminRegion" className="mt-1">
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

        {error && (
          <p className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle size={14} />
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Sending invite..." : "Send invitation"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
