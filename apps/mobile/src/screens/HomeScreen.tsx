import { useCallback, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { X } from "lucide-react-native";
import { formatMWK, formatNumber, type Meter, type TransactionWithMeter } from "shared";
import { getMyMeters, getMyTransactions, UnauthorizedError } from "../api";
import { colors, radius, spacing } from "../theme";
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
  // "See all" opens this sheet with the full list for the active filter.
  const [showAll, setShowAll] = useState(false);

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
  const recent = filtered.slice(0, 2);
  const totalSpent = filtered
    .filter((t) => t.status === "SUCCESS")
    .reduce((sum, t) => sum + Number(t.amountMWK), 0);

  function renderTx(t: TransactionWithMeter) {
    // amountMWK 0 marks a token entered from outside the app (no purchase).
    const external = Number(t.amountMWK) === 0;
    return (
      <Card key={t.id}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.txAmount}>{external ? "Token entered" : formatMWK(t.amountMWK)}</Text>
            <Text style={styles.txMeta}>
              {t.meter.meterNumber}
              {Number(t.units) > 0 ? ` · ${formatNumber(t.units)} units` : ""}
            </Text>
            <Text style={styles.txDate}>{new Date(t.createdAt).toLocaleString()}</Text>
          </View>
          <Badge
            label={t.status}
            tone={t.status === "SUCCESS" ? "success" : t.status === "FAILED" ? "failed" : "pending"}
          />
        </View>
      </Card>
    );
  }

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
          <Text
            style={styles.tileValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatNumber(meters.length)}
          </Text>
          <Text style={styles.tileLabel}>Meters</Text>
        </Card>
        <Card style={styles.tile}>
          <Text
            style={styles.tileValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatNumber(filtered.length)}
          </Text>
          <Text style={styles.tileLabel}>Purchases</Text>
        </Card>
        <Card style={styles.tile}>
          <Text
            style={styles.tileValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatMWK(totalSpent)}
          </Text>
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
              <View style={styles.meterActions}>
                <Text
                  style={styles.link}
                  onPress={() => navigation.navigate("Buy", { meterId: m.id })}
                >
                  Buy electricity →
                </Text>
                <Text
                  style={styles.link}
                  onPress={() => navigation.navigate("Recharge")}
                >
                  Enter a token →
                </Text>
              </View>
            </Card>
          ))}
          <Text style={styles.balanceNote}>
            Balance is last known — it reflects tokens entered, not live usage.
          </Text>
        </View>
      )}

      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        {filtered.length > 0 && (
          <Text style={styles.linkSmall} onPress={() => setShowAll(true)}>
            See all
          </Text>
        )}
      </View>

      {recent.length === 0 ? (
        <Card>
          <EmptyState
            title="No purchases in this period"
            subtitle="Try another date filter, or buy electricity to see activity here."
          />
        </Card>
      ) : (
        recent.map((t) => renderTx(t))
      )}

      <View style={{ height: spacing.xl }} />

      {/* Full list for the active date filter — opened from "See all". */}
      <Modal
        visible={showAll}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAll(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>All activity</Text>
              <Pressable
                hitSlop={8}
                onPress={() => setShowAll(false)}
                accessibilityLabel="Close"
                style={({ pressed }) => [styles.modalClose, pressed && { opacity: 0.5 }]}
              >
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <DateFilterBar value={filter} onChange={setFilter} years={years} />

            <ScrollView
              style={styles.modalList}
              contentContainerStyle={styles.modalListContent}
              showsVerticalScrollIndicator={false}
            >
              {filtered.length === 0 ? (
                <Card>
                  <EmptyState
                    title="No purchases in this period"
                    subtitle="Try another date filter to see more activity."
                  />
                </Card>
              ) : (
                filtered.map((t) => renderTx(t))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  tileValue: { fontSize: 20, fontWeight: "800", color: colors.green, maxWidth: "100%" },
  tileLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  meterCard: { marginBottom: spacing.sm },
  meterActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
  },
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
  txDate: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  modalClose: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalList: { marginTop: spacing.sm },
  modalListContent: { gap: spacing.sm, paddingBottom: spacing.md },
});
