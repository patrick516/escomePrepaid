import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { formatAmountInput, formatMWK, formatNumber, type Meter } from "shared";
import { buyElectricity, getMyMeters, UnauthorizedError } from "../api";
import { colors, radius, spacing } from "../theme";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import type { RootStackParamList } from "../navigation/types";

const PRESETS = [1000, 2000, 5000, 10000, 20000];

export function BuyScreen({
  navigation,
  route,
  onSessionExpired,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: RouteProp<RootStackParamList, "Buy">;
  onSessionExpired: () => void;
}) {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(route.params?.meterId ?? null);
  const [amount, setAmount] = useState("");
  const [paying, setPaying] = useState(false);
  const [phase2, setPhase2] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyMeters()
      .then((m) => {
        setMeters(m);
        if (!selectedId && m.length > 0) setSelectedId(m[0]!.id);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) onSessionExpired();
        else setError(err.message);
      });
  }, [onSessionExpired, selectedId]);

  const selected = meters.find((m) => m.id === selectedId) ?? null;
  const amountNum = Number(amount.replace(/[^0-9]/g, ""));
  const unitsEstimate = amountNum > 0 ? formatNumber((amountNum / 350).toFixed(2)) : null;

  async function handlePay() {
    if (!selected || !amountNum) return;
    setPaying(true);
    setError(null);
    try {
      const txn = await buyElectricity(selected.id, amountNum, phase2);
      if (txn.status === "SUCCESS" && (txn.token || txn.phase2Demo)) {
        navigation.navigate("Token", { transaction: txn });
      } else {
        setError(txn.failReason || "Payment failed. Please try again.");
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Buy electricity</Text>

        <Text style={styles.label}>1. Choose meter</Text>
        {meters.length === 0 ? (
          <Card>
            <Text style={styles.empty}>No meters linked yet. Add one from the Meters tab.</Text>
          </Card>
        ) : (
          meters.map((m) => (
            <Pressable key={m.id} onPress={() => setSelectedId(m.id)}>
              <Card
                style={[
                  styles.meterOption,
                  selectedId === m.id && styles.meterOptionSelected,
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
                      selectedId === m.id && styles.radioSelected,
                    ]}
                  >
                    {selectedId === m.id && <View style={styles.radioDot} />}
                  </View>
                </View>
              </Card>
            </Pressable>
          ))
        )}

        <Text style={styles.label}>2. Amount (MWK)</Text>
        <Card>
          <Input
            label="Enter amount"
            value={amount}
            onChangeText={(t) => setAmount(formatAmountInput(t))}
            placeholder="Minimum 500"
            keyboardType="number-pad"
          />
          <View style={styles.presets}>
            {PRESETS.map((p) => (
              <Pressable
                key={p}
                onPress={() => setAmount(formatAmountInput(String(p)))}
                style={[styles.preset, amountNum === p && styles.presetActive]}
              >
                <Text
                  style={[
                    styles.presetText,
                    amountNum === p && styles.presetTextActive,
                  ]}
                >
                  {formatNumber(p)}
                </Text>
              </Pressable>
            ))}
          </View>
          {unitsEstimate && (
            <Text style={styles.estimate}>≈ {formatNumber(unitsEstimate)} units (sandbox estimate)</Text>
          )}
        </Card>

        <Pressable
          onPress={() => setPhase2((v) => !v)}
          style={[styles.phase2Row, phase2 && styles.phase2RowActive]}
        >
          <View style={[styles.checkbox, phase2 && styles.checkboxOn]}>
            {phase2 && <Text style={styles.checkboxTick}>✓</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.phase2Title}>Phase 2 demo — automatic recharge</Text>
            <Text style={styles.phase2Hint}>
              No token shown, meter restores itself. Demo only — needs an ESCOM remote-capable
              meter and ESCOM authorisation (not available today).
            </Text>
          </View>
        </Pressable>

        {error && <Text style={styles.error}>{error}</Text>}

        <Button
          title={
            amountNum >= 500
              ? `Pay ${formatMWK(amountNum)}`
              : "Enter an amount"
          }
          onPress={handlePay}
          loading={paying}
          disabled={!selected || amountNum < 500}
        />

        <Text style={styles.demoNote}>
          Sandbox mode — no real money moves. A fake 20-digit token will be generated.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  heading: { fontSize: 22, fontWeight: "800", color: colors.text, marginBottom: spacing.md },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  meterOption: { marginBottom: spacing.sm },
  meterOptionSelected: {
    borderColor: colors.green,
    borderWidth: 2,
    backgroundColor: colors.greenLight,
  },
  meterNumber: { fontSize: 17, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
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
  presets: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  preset: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetActive: { backgroundColor: colors.green, borderColor: colors.green },
  presetText: { fontSize: 14, fontWeight: "600", color: colors.text },
  presetTextActive: { color: colors.white },
  estimate: { marginTop: spacing.sm, fontSize: 13, color: colors.textSecondary },
  phase2Row: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  phase2RowActive: { borderColor: colors.gold, backgroundColor: colors.goldLight },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: colors.green, borderColor: colors.green },
  checkboxTick: { color: colors.white, fontSize: 14, fontWeight: "800" },
  phase2Title: { fontSize: 14, fontWeight: "700", color: colors.text },
  phase2Hint: { fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 17 },
  error: { color: colors.danger, marginVertical: spacing.sm },
  empty: { color: colors.textSecondary, textAlign: "center" },
  demoNote: {
    marginTop: spacing.md,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
