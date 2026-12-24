import { useState } from "react";
import type { Admin } from "shared";
import { login } from "../api";
import { saveSession } from "../lib/auth";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Label, Input } from "./ui/input";
import { Button } from "./ui/button";
import { AlertCircle } from "lucide-react";
import logo from "../assets/escom-logo.png";

export function LoginScreen({ onLoggedIn }: { onLoggedIn: (admin: Admin) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { token, admin } = await login(email, password);
      saveSession(token, admin);
      onLoggedIn(admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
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
            <CardTitle>Sign in</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                {submitting ? "Signing in..." : "Sign in"}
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
