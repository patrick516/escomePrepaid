import { useCallback, useMemo, useState } from "react";
import {
  Alert,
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
import { Trash2 } from "lucide-react-native";
import { formatMWK, formatNumber, type TransactionWithMeter } from "shared";
import { deleteMyTransaction, getMyTransactions, UnauthorizedError } from "../api";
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

type HistoryNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "History">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function HistoryScreen({
  navigation,
  onSessionExpired,
}: {
  navigation: HistoryNavigation;
  onSessionExpired: () => void;
}) {
  const [transactions, setTransactions] = useState<TransactionWithMeter[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  // Default view: today only — the list stays readable as history grows.
  const [filter, setFilter] = useState<DateFilter>(defaultDateFilter);

  const load = useCallback(async () => {
    try {
      setTransactions(await getMyTransactions());
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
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

  function confirmDelete(t: TransactionWithMeter) {
    const undoNote =
      t.status === "SUCCESS" && t.redeemedAt
        ? " Its units will be removed from your balance."
        : "";
    const label = Number(t.amountMWK) > 0 ? formatMWK(t.amountMWK) : "Token entered";
    Alert.alert(
      "Delete transaction?",
      `${label} · ${t.meter.meterNumber} will be removed from your history.${undoNote}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMyTransaction(t.id);
              await load();
            } catch (err) {
              if (err instanceof UnauthorizedError) onSessionExpired();
              else Alert.alert("Error", err instanceof Error ? err.message : "Could not delete");
            }
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <DateFilterBar value={filter} onChange={setFilter} years={years} />

      {transactions.length === 0 ? (
        <Card>
          <EmptyState
            title="No purchases yet"
            subtitle="When you buy electricity, your tokens and receipts will appear here."
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Nothing in this period"
            subtitle="No transactions match the selected date filter. Try another period."
          />
        </Card>
      ) : (
        filtered.map((t) => (
          <Card key={t.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.amount}>
                  {Number(t.amountMWK) > 0 ? formatMWK(t.amountMWK) : "Token entered"}
                </Text>
                <Text style={styles.meta}>
                  {t.meter.meterNumber}
                  {Number(t.units) > 0 ? ` · ${formatNumber(t.units)} units` : ""}
                </Text>
                <Text style={styles.date}>{new Date(t.createdAt).toLocaleString()}</Text>
                {t.token ? (
                  <Text style={styles.token} numberOfLines={1}>
                    Token: {t.token}
                  </Text>
                ) : t.failReason ? (
                  <Text style={styles.failReason}>{t.failReason}</Text>
                ) : null}
                {t.status === "SUCCESS" && t.token && !t.redeemedAt && (
                  <Text
                    style={styles.enterLink}
                    onPress={() => navigation.navigate("Recharge", { token: t.token ?? undefined })}
                  >
                    Enter token to update balance →
                  </Text>
                )}
                {t.status === "SUCCESS" && t.redeemedAt && (
                  <Text style={styles.entered}>Entered ✓</Text>
                )}
              </View>
              <View style={styles.rowRight}>
                <Badge
                  label={t.status}
                  tone={
                    t.status === "SUCCESS" ? "success" : t.status === "FAILED" ? "failed" : "pending"
                  }
                />
                <Pressable
                  hitSlop={8}
                  onPress={() => confirmDelete(t)}
                  accessibilityLabel="Delete transaction"
                  style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.5 }]}
                >
                  <Trash2 size={16} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  rowRight: { alignItems: "flex-end", gap: spacing.sm },
  deleteBtn: { padding: 4 },
  amount: { fontSize: 17, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  date: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  token: {
    fontSize: 13,
    color: colors.green,
    fontWeight: "600",
    marginTop: 6,
    fontVariant: ["tabular-nums"],
  },
  failReason: { fontSize: 13, color: colors.danger, marginTop: 6 },
  enterLink: { fontSize: 13, color: colors.green, fontWeight: "700", marginTop: 6 },
  entered: { fontSize: 12, color: colors.textSecondary, marginTop: 6, fontStyle: "italic" },
});
