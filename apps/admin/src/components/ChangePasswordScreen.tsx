import { useState } from "react";
import type { Admin } from "shared";
import { changePassword } from "../api";
import { saveSession } from "../lib/auth";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Label, Input } from "./ui/input";
import { Button } from "./ui/button";
import { AlertCircle, KeyRound } from "lucide-react";
import logo from "../assets/escom-logo.png";

/**
 * First-login screen for invited Region Admins: they signed in with the
 * generated default password and must set their own before using the portal.
 */
export function ChangePasswordScreen({
  token,
  admin,
  onPasswordChanged,
}: {
  token: string;
  admin: Admin;
  onPasswordChanged: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      await changePassword(password);
      // Keep the existing session — only the password changed.
      saveSession(token, admin);
      onPasswordChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the password");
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
            <h1 className="text-xl font-bold">Set your password</h1>
            <p className="text-sm text-white/70">
              You signed in with a default password — choose your own to continue.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound size={18} /> Change password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  autoFocus
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat the new password"
                  minLength={8}
                  required
                />
              </div>

              {error && (
                <p className="flex items-center gap-2 text-sm text-red-600">
                  <AlertCircle size={16} />
                  {error}
                </p>
              )}

              <Button type="submit" disabled={submitting} className="w-full justify-center">
                {submitting ? "Saving..." : "Save password & continue"}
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
