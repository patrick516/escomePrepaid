import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { Meter } from "shared";
import { getMyMeters, UnauthorizedError } from "../api";
import { colors, spacing } from "../theme";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import type { MainTabParamList, RootStackParamList } from "../navigation/types";

type MetersNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Meters">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function MetersScreen({
  navigation,
  onSessionExpired,
}: {
  navigation: MetersNavigation;
  onSessionExpired: () => void;
}) {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setMeters(await getMyMeters());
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
      <Button
        title="+ Add meter"
        onPress={() => navigation.navigate("ClaimMeter")}
        style={{ marginBottom: spacing.md }}
      />

      {meters.length === 0 ? (
        <Card>
          <EmptyState
            title="No meters linked"
            subtitle="Enter your ESCOM meter number to link it to your account. Only provisioned meters can be claimed."
          />
        </Card>
      ) : (
        meters.map((m) => (
          <Card key={m.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.meterNumber}>{m.meterNumber}</Text>
                <Text style={styles.meterName}>{m.customerName}</Text>
                {m.accountNumber ? (
                  <Text style={styles.account}>Account: {m.accountNumber}</Text>
                ) : null}
              </View>
              <View style={styles.badges}>
                <Badge label={m.status} tone={m.status === "ACTIVE" ? "success" : "default"} />
                <Badge label={m.region} tone="default" />
              </View>
            </View>

            <View style={styles.actions}>
              <View style={styles.actionLinks}>
                <Text
                  style={styles.link}
                  onPress={() => navigation.navigate("Buy", { meterId: m.id })}
                >
                  Buy electricity
                </Text>
                <Text
                  style={styles.link}
                  onPress={() => navigation.navigate("Recharge")}
                >
                  Enter token
                </Text>
              </View>
              <Text style={styles.linkMuted}>KRN {m.krn}</Text>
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
  meterNumber: { fontSize: 18, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  meterName: { fontSize: 14, color: colors.text, marginTop: 2 },
  account: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  badges: { gap: 6, alignItems: "flex-end" },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  link: { color: colors.green, fontWeight: "600", fontSize: 14 },
  linkMuted: { color: colors.textSecondary, fontSize: 12 },
  actionLinks: { flexDirection: "row", gap: spacing.md },
});
