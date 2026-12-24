import type { Admin } from "shared";

const TOKEN_KEY = "escom_admin_token";
const ADMIN_KEY = "escom_admin";
const MUST_CHANGE_KEY = "escom_admin_must_change";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getAdmin(): Admin | null {
  const raw = localStorage.getItem(ADMIN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Admin;
  } catch {
    return null;
  }
}

export function saveSession(token: string, admin: Admin): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
}

/** Invited admins must set their own password before using the portal. */
export function getMustChangePassword(): boolean {
  return localStorage.getItem(MUST_CHANGE_KEY) === "1";
}

export function setMustChangePassword(value: boolean): void {
  if (value) localStorage.setItem(MUST_CHANGE_KEY, "1");
  else localStorage.removeItem(MUST_CHANGE_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);
  localStorage.removeItem(MUST_CHANGE_KEY);
}
