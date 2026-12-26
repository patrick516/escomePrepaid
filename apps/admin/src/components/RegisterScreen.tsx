import { useState } from "react";
import type { Admin } from "shared";
import { setupFirstAdmin } from "../api";
import { saveSession } from "../lib/auth";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Label, Input } from "./ui/input";
import { Button } from "./ui/button";
import { AlertCircle } from "lucide-react";
import logo from "../assets/escom-logo.png";

/** First-run registration — shown when no admin account exists yet.
 *  The first person to register becomes the Super Admin automatically. */
export function RegisterScreen({
  onRegistered,
}: {
  onRegistered: (admin: Admin) => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [position, setPosition] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      const { token, admin } = await setupFirstAdmin({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location: location.trim(),
        position: position.trim(),
        password,
      });
      saveSession(token, admin);
      onRegistered(admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-escom-green-dark p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <img src={logo} alt="ESCOM logo" className="h-20 w-20 object-contain" />
          <div className="text-center text-white">
            <h1 className="text-xl font-bold">ESCOM Prepaid Admin</h1>
            <p className="text-sm text-white/70 italic">Power All Day, Every Day</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create the first account</CardTitle>
            <p className="text-sm text-gray-500">
              No admin exists yet. This first account becomes the{" "}
              <span className="font-medium text-escom-green">Super Admin</span> and can
              invite region admins afterwards.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="firstName">First name *</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoComplete="given-name"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last name *</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    autoComplete="family-name"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="phone">Phone number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+265 99 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="position">Position of work *</Label>
                  <Input
                    id="position"
                    placeholder="e.g. IT Officer"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="location">Location of residence *</Label>
                <Input
                  id="location"
                  placeholder="e.g. Area 47, Lilongwe"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  autoComplete="street-address"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="confirm">Confirm password *</Label>
                  <Input
                    id="confirm"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="flex items-center gap-2 text-sm text-red-600">
                  <AlertCircle size={16} />
                  {error}
                </p>
              )}

              <Button type="submit" disabled={submitting} className="w-full justify-center">
                {submitting ? "Creating account..." : "Create Super Admin account"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-white/50">
          Prototype Phase &middot; Sandbox mode
        </p>
      </div>
    </div>
  );
}
