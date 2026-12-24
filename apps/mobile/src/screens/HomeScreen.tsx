import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { formatMWK, formatNumber, type Meter, type TransactionWithMeter } from "shared";
import { getMyMeters, getMyTransactions, UnauthorizedError } from "../api";
import { colors, spacing } from "../theme";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { EmptyState } from "../components/EmptyState";
import { DateFilterBar } from "../components/DateFilterBar";
import {
  defaultDateFilter,
  filterByDate,
  yearsIn,
  type DateFilter,
} from "../lib/dateFilter";
import type { MainTabParamList, RootStackParamList } from "../navigation/types";

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function HomeScreen({
  navigation,
  customerName,
  onSessionExpired,
}: {
  navigation: HomeNavigation;
  customerName: string;
  onSessionExpired: () => void;
}) {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [transactions, setTransactions] = useState<TransactionWithMeter[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Default view: today only — keeps the dashboard readable as history grows.
  const [filter, setFilter] = useState<DateFilter>(defaultDateFilter);

  const load = useCallback(async () => {
    try {
      const [m, t] = await Promise.all([getMyMeters(), getMyTransactions()]);
      setMeters(m);
      setTransactions(t);
      setError(null);
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }, [onSessionExpired]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const filtered = useMemo(() => filterByDate(transactions, filter), [transactions, filter]);
  const years = useMemo(() => yearsIn(transactions), [transactions]);
  const recent = filtered.slice(0, 5);
  const totalSpent = filtered
    .filter((t) => t.status === "SUCCESS")
    .reduce((sum, t) => sum + Number(t.amountMWK), 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.greeting}>Hello, {customerName.split(" ")[0]} 👋</Text>
      <Text style={styles.subgreeting}>Here’s your electricity at a glance</Text>

      {error && <Text style={styles.error}>{error}</Text>}

      <DateFilterBar value={filter} onChange={setFilter} years={years} />

      <View style={styles.tiles}>
        <Card style={styles.tile}>
          <Text style={styles.tileValue}>{formatNumber(meters.length)}</Text>
          <Text style={styles.tileLabel}>Meters</Text>
        </Card>
        <Card style={styles.tile}>
          <Text style={styles.tileValue}>{formatNumber(filtered.length)}</Text>
          <Text style={styles.tileLabel}>Purchases</Text>
        </Card>
        <Card style={styles.tile}>
          <Text style={styles.tileValue}>{formatMWK(totalSpent)}</Text>
          <Text style={styles.tileLabel}>Total spent</Text>
        </Card>
      </View>

      {meters.length === 0 ? (
        <Card>
          <EmptyState
            title="No meters yet"
            subtitle="Add your ESCOM meter number to start buying electricity."
          />
          <Text
            style={styles.link}
            onPress={() => navigation.navigate("ClaimMeter")}
          >
            + Add your first meter
          </Text>
        </Card>
      ) : (
        <View>
          <Text style={styles.sectionTitle}>Your meters</Text>
          {meters.map((m) => (
            <Card key={m.id} style={styles.meterCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.meterNumber}>{m.meterNumber}</Text>
                  <Text style={styles.meterName}>{m.customerName}</Text>
                </View>
                <Badge label={m.region} tone="default" />
              </View>
              <View style={styles.balanceRow}>
                <Text style={styles.balanceValue}>
                  ⚡ {formatNumber(Number(m.unitsBalance))} units
                </Text>
                <Text style={styles.balanceLabel}>last known</Text>
              </View>
              <Text
                style={styles.link}
                onPress={() => navigation.navigate("Buy", { meterId: m.id })}
              >
                Buy electricity →
              </Text>
            </Card>
          ))}
          <Text style={styles.balanceNote}>
            Balance is last known — it reflects tokens entered, not live usage.
          </Text>
        </View>
      )}

      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <Text style={styles.linkSmall} onPress={() => navigation.navigate("History")}>
          See all
        </Text>
      </View>

      {recent.length === 0 ? (
        <Card>
          <EmptyState
            title="No purchases in this period"
            subtitle="Try another date filter, or buy electricity to see activity here."
          />
        </Card>
      ) : (
        recent.map((t) => (
          <Card key={t.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.txAmount}>{formatMWK(t.amountMWK)}</Text>
                <Text style={styles.txMeta}>
                  {t.meter.meterNumber} · {formatNumber(t.units)} units
                </Text>
              </View>
              <Badge
                label={t.status}
                tone={t.status === "SUCCESS" ? "success" : t.status === "FAILED" ? "failed" : "pending"}
              />
            </View>
          </Card>
        ))
      )}

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  greeting: { fontSize: 24, fontWeight: "800", color: colors.text },
  subgreeting: { fontSize: 14, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.md },
  error: { color: colors.danger, marginBottom: spacing.sm },
  tiles: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  tile: { flex: 1, alignItems: "center", marginBottom: 0 },
  tileValue: { fontSize: 20, fontWeight: "800", color: colors.green },
  tileLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  meterCard: { marginBottom: spacing.sm },
  meterNumber: { fontSize: 18, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  meterName: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  balanceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  balanceValue: { fontSize: 17, fontWeight: "800", color: colors.green },
  balanceLabel: { fontSize: 12, color: colors.textSecondary, fontStyle: "italic" },
  balanceNote: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: {
    color: colors.green,
    fontWeight: "600",
    fontSize: 14,
    marginTop: spacing.sm,
  },
  linkSmall: {
    color: colors.green,
    fontWeight: "600",
    fontSize: 14,
    marginTop: spacing.sm,
  },
  txAmount: { fontSize: 16, fontWeight: "700", color: colors.text },
  txMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
});
