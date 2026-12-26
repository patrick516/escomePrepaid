/**
 * Customer sign-in PIN rules: exactly 4 digits, and never a consecutive
 * run — ascending (1234, 6789) or descending (4321, 9876).
 * Returns an error message, or null when the PIN is acceptable.
 * (Mirrors apps/backend/src/lib/pin.ts — the backend enforces the same rules.)
 */
export function validatePin(pin: string): string | null {
  if (!/^\d{4}$/.test(pin)) {
    return "PIN must be exactly 4 digits";
  }
  let ascending = true;
  let descending = true;
  for (let i = 1; i < pin.length; i++) {
    const diff = pin.charCodeAt(i) - pin.charCodeAt(i - 1);
    if (diff !== 1) ascending = false;
    if (diff !== -1) descending = false;
  }
  if (ascending || descending) {
    return "PIN cannot be consecutive digits like 1234 or 4321";
  }
  return null;
}
