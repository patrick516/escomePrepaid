import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { formatMWK, formatNumber, type TransactionWithMeter } from "shared";
import { getMyTransactions, UnauthorizedError } from "../api";
import { colors, spacing } from "../theme";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { EmptyState } from "../components/EmptyState";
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

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {transactions.length === 0 ? (
        <Card>
          <EmptyState
            title="No purchases yet"
            subtitle="When you buy electricity, your tokens and receipts will appear here."
          />
        </Card>
      ) : (
        transactions.map((t) => (
          <Card key={t.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.amount}>{formatMWK(t.amountMWK)}</Text>
                <Text style={styles.meta}>
                  {t.meter.meterNumber} · {formatNumber(t.units)} units
                </Text>
                <Text style={styles.date}>{new Date(t.createdAt).toLocaleString()}</Text>
                {t.token ? (
                  <Text style={styles.token} numberOfLines={1}>
                    Token: {t.token}
                  </Text>
                ) : t.failReason ? (
                  <Text style={styles.failReason}>{t.failReason}</Text>
                ) : null}
                {t.status === "SUCCESS" && t.phase2Demo && (
                  <Text style={styles.entered}>Phase 2 · auto-recharged</Text>
                )}
                {t.status === "SUCCESS" && t.token && !t.redeemedAt && (
                  <Text
                    style={styles.enterLink}
                    onPress={() => navigation.navigate("Recharge", { token: t.token ?? undefined })}
                  >
                    Enter token to update balance →
                  </Text>
                )}
                {t.status === "SUCCESS" && t.redeemedAt && !t.phase2Demo && (
                  <Text style={styles.entered}>Entered ✓</Text>
                )}
              </View>
              <Badge
                label={t.status}
                tone={
                  t.status === "SUCCESS" ? "success" : t.status === "FAILED" ? "failed" : "pending"
                }
              />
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
