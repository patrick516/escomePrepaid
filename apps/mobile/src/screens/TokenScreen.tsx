import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import { formatMWK, formatNumber } from "shared";
import { colors, radius, spacing } from "../theme";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import type { RootStackParamList } from "../navigation/types";

export function TokenScreen({
  navigation,
  route,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: RouteProp<RootStackParamList, "Token">;
}) {
  const { transaction } = route.params;
  const [copied, setCopied] = useState(false);

  const token = transaction.token ?? "";
  const grouped = token.replace(/(\d{4})(?=\d)/g, "$1  ");
  const isPhase2 = transaction.phase2Demo;
  const autoOpened = useRef(false);

  // After the token is shown, immediately open the recharge dialog —
  // pre-filled with this token — so the customer can credit their balance.
  useEffect(() => {
    if (!isPhase2 && token && !autoOpened.current) {
      autoOpened.current = true;
      navigation.navigate("Recharge", { token });
    }
  }, [isPhase2, token, navigation]);

  async function handleCopy() {
    await Clipboard.setStringAsync(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Phase 2 vision demo: automatic remote recharge — no token, no manual step.
  if (isPhase2) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.successHeader}>
          <Text style={styles.successIcon}>⚡</Text>
          <Text style={styles.successTitle}>Electricity restored!</Text>
          <Text style={styles.successMeta}>
            {formatMWK(transaction.amountMWK)} · {formatNumber(transaction.units)} units ·{" "}
            {transaction.meter.meterNumber}
          </Text>
        </View>

        <View style={styles.phase2Badge}>
          <Text style={styles.phase2BadgeText}>Phase 2 demo — automatic remote recharge</Text>
        </View>

        <Card>
          <Text style={styles.phase2Note}>
            This demonstrates the future remote-recharge flow: no token is shown and no manual
            entry is needed. It requires an ESCOM remote-capable meter and ESCOM authorisation,
            which are not available today.
          </Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Reference</Text>
            <Text style={styles.detailValue}>{transaction.reference}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Meter</Text>
            <Text style={styles.detailValue}>{transaction.meter.meterNumber}</Text>
          </View>
          <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>
              {new Date(transaction.createdAt).toLocaleString()}
            </Text>
          </View>
        </Card>

        <Button
          title="Done"
          variant="secondary"
          onPress={() => navigation.popToTop()}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.successHeader}>
        <Text style={styles.successIcon}>⚡</Text>
        <Text style={styles.successTitle}>Electricity purchased!</Text>
        <Text style={styles.successMeta}>
          {formatMWK(transaction.amountMWK)} · {formatNumber(transaction.units)} units ·{" "}
          {transaction.meter.meterNumber}
        </Text>
      </View>

      <Card style={styles.tokenCard}>
        <Text style={styles.tokenLabel}>Your STS token</Text>
        <Text style={styles.token}>{grouped}</Text>
        <Text style={styles.tokenHint}>
          Type these 20 digits into your CIU keypad to credit your meter.
        </Text>
        <Button
          title={copied ? "Copied!" : "Copy token"}
          variant={copied ? "secondary" : "primary"}
          onPress={handleCopy}
          style={{ marginTop: spacing.md }}
        />
      </Card>

      <Button
        title="Enter token in app to update balance"
        variant="secondary"
        onPress={() => navigation.navigate("Recharge", { token })}
      />

      <Card>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Reference</Text>
          <Text style={styles.detailValue}>{transaction.reference}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Meter</Text>
          <Text style={styles.detailValue}>{transaction.meter.meterNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Units</Text>
          <Text style={styles.detailValue}>{formatNumber(transaction.units)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>
            {new Date(transaction.createdAt).toLocaleString()}
          </Text>
        </View>
      </Card>

      <Button
        title="Done"
        variant="secondary"
        onPress={() => navigation.popToTop()}
        style={{ marginTop: spacing.sm }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  successHeader: { alignItems: "center", paddingVertical: spacing.lg },
  successIcon: { fontSize: 48 },
  successTitle: { fontSize: 22, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
  successMeta: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  tokenCard: {
    backgroundColor: colors.greenDark,
    borderColor: colors.greenDark,
    alignItems: "center",
    paddingVertical: spacing.lg,
  },
  tokenLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  token: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.gold,
    marginTop: spacing.sm,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
    letterSpacing: 1,
  },
  tokenHint: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    marginTop: spacing.sm,
    lineHeight: 18,
    paddingHorizontal: spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { fontSize: 14, color: colors.textSecondary },
  detailValue: { fontSize: 14, fontWeight: "600", color: colors.text },
  phase2Badge: {
    alignSelf: "center",
    backgroundColor: colors.goldLight,
    borderColor: colors.gold,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginBottom: spacing.md,
  },
  phase2BadgeText: { fontSize: 12, fontWeight: "700", color: colors.greenDark },
  phase2Note: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
});
