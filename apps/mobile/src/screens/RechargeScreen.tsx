import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { Meter, TransactionWithMeter } from "shared";
import { formatNumber } from "shared";
import { redeemToken, UnauthorizedError } from "../api";
import { colors, spacing } from "../theme";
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ meter: Meter; txn: TransactionWithMeter } | null>(null);

  const valid = digits.length === 20;

  async function handleRedeem() {
    if (!valid) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await redeemToken(digits);
      setResult({ meter: res.meter, txn: res.transaction });
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Could not enter the token");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const added = Number(result.txn.units);
    const balance = Number(result.meter.unitsBalance);
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.successHeader}>
          <Text style={styles.successIcon}>⚡</Text>
          <Text style={styles.successTitle}>Electricity recharged!</Text>
          <Text style={styles.successMeta}>
            +{formatNumber(added)} units · {result.meter.meterNumber}
          </Text>
        </View>

        <Card>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Units added</Text>
            <Text style={styles.detailValue}>+{formatNumber(added)}</Text>
          </View>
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
          This updates the app’s last-known balance only. To credit a real meter, type the token
          into your CIU keypad.
        </Text>

        <Button title="Done" variant="secondary" onPress={() => navigation.popToTop()} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Enter your token</Text>
      <Text style={styles.subheading}>
        Type the 20-digit STS token from your purchase to update this meter’s balance.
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
          title="Recharge"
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
});
