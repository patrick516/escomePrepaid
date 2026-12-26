import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { MeterPreview } from "shared";
import { login, previewMeter, register } from "../api";
import { saveSession } from "../lib/auth";
import { validatePin } from "../lib/pin";
import { colors, radius, spacing } from "../theme";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { PhoneInput } from "../components/PhoneInput";
import { PasswordInput } from "../components/PasswordInput";

type Mode = "login" | "register";

export function AuthScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [mode, setMode] = useState<Mode>("login");

  // Login fields
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register fields — meter-first
  const [meterNumber, setMeterNumber] = useState("");
  const [preview, setPreview] = useState<MeterPreview | null>(null);
  const [regPhone, setRegPhone] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regPinConfirm, setRegPinConfirm] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetAll() {
    setLoginPhone("");
    setLoginPassword("");
    setMeterNumber("");
    setPreview(null);
    setRegPhone("");
    setRegPin("");
    setRegPinConfirm("");
    setError(null);
    setSubmitting(false);
  }

  function switchMode(next: Mode) {
    setMode(next);
    resetAll();
  }

  // Step 1 of register: check the meter against ESCOM's record and show
  // the customer details captured at provisioning.
  async function handleVerifyMeter() {
    setSubmitting(true);
    setError(null);
    try {
      const result = await previewMeter(meterNumber.trim());
      setPreview(result);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "Could not check this meter");
    } finally {
      setSubmitting(false);
    }
  }

  function handleChangeMeter(text: string) {
    setMeterNumber(text.replace(/[^0-9]/g, ""));
    setPreview(null);
    setError(null);
  }

  // Step 2 of register: confirm the record + create the 4-digit PIN.
  async function handleRegister() {
    if (pinError) {
      setError(pinError);
      return;
    }
    if (regPin !== regPinConfirm) {
      setError("PINs do not match");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      // When provisioning captured the customer's details (incl. phone),
      // only the PIN is needed — otherwise phone creates a fresh account.
      const needsPhone = !preview?.profile;
      const res = await register(
        meterNumber.trim(),
        regPin,
        needsPhone ? regPhone.trim() : undefined
      );
      await saveSession(res.token, res.customer);
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await login(loginPhone, loginPassword);
      await saveSession(res.token, res.customer);
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  const phoneValid = (p: string) => p.startsWith("+265") && p.length === 13;
  const meterValid = meterNumber.length >= 6;
  const needsPhone = !preview?.profile;
  // Rules live in validatePin: 4 digits, never 1234/4321-style runs.
  const pinError = validatePin(regPin);
  const pinMismatch = regPinConfirm.length > 0 && regPin !== regPinConfirm;
  const canSubmitRegister =
    !!preview &&
    pinError === null &&
    !pinMismatch &&
    (!needsPhone || phoneValid(regPhone));

  const profile = preview?.profile ?? null;
  // Priority: server error, then a finished-but-rejected PIN, then mismatch.
  const step2Error =
    error ??
    (regPin.length === 4 ? pinError : null) ??
    (pinMismatch ? "PINs do not match" : null);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>⚡</Text>
          </View>
          <Text style={styles.title}>ESCOM Prepaid</Text>
          <Text style={styles.subtitle}>Power All Day, Every Day</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <Pressable
              onPress={() => switchMode("login")}
              style={[styles.tab, mode === "login" && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>
                Sign in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchMode("register")}
              style={[styles.tab, mode === "register" && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>
                Create account
              </Text>
            </Pressable>
          </View>

          {/* ========== SIGN IN ========== */}
          {mode === "login" && (
            <View>
              <PhoneInput value={loginPhone} onChange={setLoginPhone} />
              <PasswordInput
                label="Password / PIN"
                value={loginPassword}
                onChangeText={setLoginPassword}
                placeholder="Your password or 4-digit PIN"
              />

              {error && <Text style={styles.error}>{error}</Text>}

              <Button
                title="Sign in"
                onPress={handleLogin}
                loading={submitting}
                disabled={!phoneValid(loginPhone) || !loginPassword}
              />

              <Text style={styles.hint}>
                Demo: 991234567 / GracePass123{"\n"}
                or 991111111 / Customer123!
              </Text>
            </View>
          )}

          {/* ========== CREATE ACCOUNT (meter-first) ========== */}
          {mode === "register" && (
            <View>
              {!preview ? (
                <>
                  <Text style={styles.stepLabel}>Step 1 of 2 — your meter</Text>
                  <Input
                    label="Meter number"
                    value={meterNumber}
                    onChangeText={handleChangeMeter}
                    placeholder="As printed on your ESCOM meter"
                    keyboardType="number-pad"
                    maxLength={12}
                  />
                  <Text style={styles.stepHelp}>
                    Enter the meter number configured by ESCOM. We’ll check it against their
                    record before you continue.
                  </Text>

                  {error && <Text style={styles.error}>{error}</Text>}

                  <Button
                    title="Check meter"
                    onPress={handleVerifyMeter}
                    loading={submitting}
                    disabled={!meterValid}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.stepLabel}>Step 2 of 2 — confirm & create PIN</Text>

                  {/* ESCOM record captured at provisioning */}
                  <View style={styles.meterConfirmed}>
                    <Text style={styles.meterConfirmedLabel}>Name on ESCOM record</Text>
                    <Text style={styles.meterConfirmedName}>{preview.customerName}</Text>
                    <Text style={styles.meterConfirmedMeta}>
                      Meter {preview.meterNumber} · {preview.region} Region
                      {preview.accountNumber ? ` · ${preview.accountNumber}` : ""}
                    </Text>

                    {profile && (
                      <View style={styles.profileRows}>
                        <View style={styles.profileRow}>
                          <Text style={styles.profileKey}>Phone</Text>
                          <Text style={styles.profileVal}>{profile.phoneMasked}</Text>
                        </View>
                        {!!profile.district && (
                          <View style={styles.profileRow}>
                            <Text style={styles.profileKey}>District</Text>
                            <Text style={styles.profileVal}>{profile.district}</Text>
                          </View>
                        )}
                        {!!profile.address && (
                          <View style={styles.profileRow}>
                            <Text style={styles.profileKey}>Address</Text>
                            <Text style={styles.profileVal}>{profile.address}</Text>
                          </View>
                        )}
                        {!!profile.serviceCategory && (
                          <View style={styles.profileRow}>
                            <Text style={styles.profileKey}>Category</Text>
                            <Text style={styles.profileVal}>
                              {profile.serviceCategory.charAt(0) +
                                profile.serviceCategory.slice(1).toLowerCase()}
                            </Text>
                          </View>
                        )}
                        {!!profile.tariffCode && (
                          <View style={styles.profileRow}>
                            <Text style={styles.profileKey}>Tariff</Text>
                            <Text style={styles.profileVal}>{profile.tariffCode}</Text>
                          </View>
                        )}
                      </View>
                    )}

                    <Pressable onPress={() => setPreview(null)}>
                      <Text style={styles.changeMeter}>← Use a different meter</Text>
                    </Pressable>
                  </View>

                  {/* Only needed when provisioning didn't capture a phone */}
                  {needsPhone && <PhoneInput value={regPhone} onChange={setRegPhone} />}

                  <PasswordInput
                    label="Create PIN"
                    value={regPin}
                    onChangeText={(t) => setRegPin(t.replace(/[^0-9]/g, ""))}
                    placeholder="4 digits"
                    keyboardType="number-pad"
                    maxLength={4}
                    textContentType="none"
                  />
                  <PasswordInput
                    label="Confirm PIN"
                    value={regPinConfirm}
                    onChangeText={(t) => setRegPinConfirm(t.replace(/[^0-9]/g, ""))}
                    placeholder="Re-enter your PIN"
                    keyboardType="number-pad"
                    maxLength={4}
                    textContentType="none"
                  />

                  {step2Error && <Text style={styles.error}>{step2Error}</Text>}

                  <Button
                    title="Create account"
                    onPress={handleRegister}
                    loading={submitting}
                    disabled={!canSubmitRegister}
                  />

                  <Text style={styles.hint}>
                    {needsPhone
                      ? "Your name comes from ESCOM’s record — you don’t type it."
                      : "The details above come from ESCOM’s record — confirm they’re yours, then set your PIN."}
                  </Text>
                </>
              )}
            </View>
          )}
        </View>

        <Text style={styles.footer}>Prototype · Sandbox mode · No real tokens</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.greenDark },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  header: {
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  logoText: { fontSize: 36 },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.white,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    fontStyle: "italic",
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: colors.green,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.green,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  stepHelp: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  meterConfirmed: {
    backgroundColor: colors.greenLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.green,
  },
  meterConfirmedLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  meterConfirmedName: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.greenDark,
    marginTop: 2,
  },
  meterConfirmedMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileRows: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(11,107,58,0.2)",
  },
  profileRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
    gap: spacing.sm,
  },
  profileKey: {
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  profileVal: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.greenDark,
    flexShrink: 1,
    textAlign: "right",
  },
  changeMeter: {
    fontSize: 13,
    color: colors.green,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  hint: {
    marginTop: spacing.md,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
  footer: {
    marginTop: spacing.lg,
    fontSize: 11,
    color: "rgba(255,255,255,0.45)",
    textAlign: "center",
  },
});
