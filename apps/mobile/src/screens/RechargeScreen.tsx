import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { Meter, TransactionWithMeter } from "shared";
import { formatNumber } from "shared";
import { confirmExternalToken, getMyMeters, redeemToken, UnauthorizedError } from "../api";
import { colors, radius, spacing } from "../theme";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import type { RootStackParamList } from "../navigation/types";

function groupToken(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function RechargeScreen({
  navigation,
  route,
  onSessionExpired,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: RouteProp<RootStackParamList, "Recharge">;
  onSessionExpired: () => void;
}) {
  const prefill = (route.params?.token ?? "").replace(/\D/g, "").slice(0, 20);
  const [digits, setDigits] = useState(prefill);
  // "token": enter the 20 digits. "external": the app doesn't know this
  // token (bought outside the app) — pick the meter and, optionally, units.
  const [step, setStep] = useState<"token" | "external">("token");
  const [meters, setMeters] = useState<Meter[]>([]);
  const [meterId, setMeterId] = useState<string | null>(null);
  const [units, setUnits] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ meter: Meter; txn: TransactionWithMeter } | null>(null);

  const valid = digits.length === 20;

  function loadMeters() {
    getMyMeters()
      .then((ms) => {
        setMeters(ms);
        setMeterId((prev) => prev ?? (ms.length > 0 ? ms[0]!.id : null));
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err instanceof Error ? err.message : "Could not load your meters");
      });
  }

  async function handleRedeem() {
    if (!valid) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await redeemToken(digits);
      if (res.status === "external") {
        setStep("external");
        loadMeters();
      } else {
        setResult({ meter: res.meter, txn: res.transaction });
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Could not enter the token");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmExternal() {
    if (!valid || !meterId) return;
    setSubmitting(true);
    setError(null);
    try {
      const trimmed = units.replace(/[^\d.]/g, "");
      const res = await confirmExternalToken(
        digits,
        meterId,
        trimmed ? Number(trimmed) : undefined
      );
      if (res.status === "external") {
        setError("Something went wrong — please try again.");
      } else {
        setResult({ meter: res.meter, txn: res.transaction });
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Could not save the token");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const added = Number(result.txn.units);
    const balance = Number(result.meter.unitsBalance);
    const hasUnits = added > 0;
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.successHeader}>
          <Text style={styles.successIcon}>⚡</Text>
          <Text style={styles.successTitle}>
            {hasUnits ? "Electricity recharged!" : "Token recorded!"}
          </Text>
          <Text style={styles.successMeta}>
            {hasUnits ? `+${formatNumber(added)} units · ` : ""}
            {result.meter.meterNumber}
          </Text>
        </View>

        <Card>
          {hasUnits && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Units added</Text>
              <Text style={styles.detailValue}>+{formatNumber(added)}</Text>
            </View>
          )}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Balance (last known)</Text>
            <Text style={styles.detailValue}>{formatNumber(balance)} units</Text>
          </View>
          <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.detailLabel}>Reference</Text>
            <Text style={styles.detailValue}>{result.txn.reference}</Text>
          </View>
        </Card>

        <Text style={styles.note}>
          {hasUnits
            ? "This updates the app’s last-known balance only. To credit a real meter, type the token into your CIU keypad."
            : "Units weren’t provided, so your balance is unchanged. To credit a real meter, type the token into your CIU keypad."}
        </Text>

        <Button title="Done" variant="secondary" onPress={() => navigation.popToTop()} />
      </ScrollView>
    );
  }

  if (step === "external") {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Which meter is this for?</Text>
        <Text style={styles.subheading}>
          This token wasn’t bought in the app. Pick the meter it belongs to and we’ll record it in
          your history.
        </Text>

        <Card>
          {meters.length === 0 ? (
            <Text style={styles.emptyMeters}>Loading your meters…</Text>
          ) : (
            meters.map((m) => (
              <Pressable key={m.id} onPress={() => setMeterId(m.id)}>
                <View
                  style={[
                    styles.meterOption,
                    meterId === m.id && styles.meterOptionSelected,
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.meterNumber}>{m.meterNumber}</Text>
                      <Text style={styles.meterName}>{m.customerName}</Text>
                    </View>
                    <View
                      style={[
                        styles.radio,
                        meterId === m.id && styles.radioSelected,
                      ]}
                    >
                      {meterId === m.id && <View style={styles.radioDot} />}
                    </View>
                  </View>
                </View>
              </Pressable>
            ))
          )}

          <View style={styles.unitsBlock}>
            <Input
              label="Units received (optional)"
              value={units}
              onChangeText={setUnits}
              placeholder="As shown on your meter"
              keyboardType="decimal-pad"
            />
            <Text style={styles.unitsHint}>
              Add the units your meter displayed to update your balance. You can skip this.
            </Text>
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <Button
            title="Save token"
            onPress={handleConfirmExternal}
            loading={submitting}
            disabled={!meterId}
          />
          <Text style={styles.backLink} onPress={() => setStep("token")}>
            ← Back
          </Text>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Enter your token</Text>
      <Text style={styles.subheading}>
        Type the 20-digit STS token — whether you bought it in the app or somewhere else — to
        record it and update this meter’s balance.
      </Text>

      <Card>
        <Input
          label="20-digit token"
          value={groupToken(digits)}
          onChangeText={(t) => setDigits(t.replace(/\D/g, "").slice(0, 20))}
          placeholder="0000 0000 0000 0000 0000"
          keyboardType="number-pad"
          maxLength={24}
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Button
          title="Continue"
          onPress={handleRedeem}
          loading={submitting}
          disabled={!valid}
        />
      </Card>

      <Text style={styles.note}>
        Entering the token here records it against your meter’s last-known balance. It never sends
        anything to your physical meter — you still type the token into your CIU keypad.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  heading: { fontSize: 22, fontWeight: "800", color: colors.text, marginBottom: spacing.xs },
  subheading: { fontSize: 14, color: colors.textSecondary, marginBottom: spacing.md, lineHeight: 20 },
  successHeader: { alignItems: "center", paddingVertical: spacing.lg },
  successIcon: { fontSize: 48 },
  successTitle: { fontSize: 22, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
  successMeta: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { fontSize: 14, color: colors.textSecondary },
  detailValue: { fontSize: 14, fontWeight: "600", color: colors.text },
  error: { color: colors.danger, marginBottom: spacing.sm },
  note: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginVertical: spacing.md,
  },
  emptyMeters: { fontSize: 14, color: colors.textSecondary, textAlign: "center" },
  meterOption: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  meterOptionSelected: {
    borderColor: colors.green,
    borderWidth: 2,
    backgroundColor: colors.greenLight,
  },
  meterNumber: { fontSize: 16, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  meterName: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: { borderColor: colors.green },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.green,
  },
  unitsBlock: { marginTop: spacing.xs, marginBottom: spacing.sm },
  unitsHint: { fontSize: 12, color: colors.textSecondary, lineHeight: 16, marginTop: 4 },
  backLink: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.md,
  },
});
