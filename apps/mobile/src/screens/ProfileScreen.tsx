import { StyleSheet, Text, View } from "react-native";
import type { CustomerSession } from "shared";
import { colors, radius, spacing } from "../theme";
import { Card } from "../components/Card";
import { Button } from "../components/Button";

export function ProfileScreen({
  customer,
  onLogout,
}: {
  customer: CustomerSession;
  onLogout: () => void;
}) {
  const initials = customer.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.phone}>{customer.phone}</Text>
      </View>

      <View style={styles.body}>
        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Account</Text>
            <Text style={styles.value}>Customer</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Phone</Text>
            <Text style={styles.value}>{customer.phone}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Mode</Text>
            <Text style={styles.value}>Sandbox (demo)</Text>
          </View>
        </Card>

        <Text style={styles.about}>
          ESCOM Prepaid App — Prototype Phase.{"\n"}
          Tokens generated here are fake and will not work on real meters.
        </Text>

        <Button title="Sign out" variant="danger" onPress={onLogout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.green,
    alignItems: "center",
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 26, fontWeight: "800", color: colors.greenDark },
  name: { fontSize: 20, fontWeight: "800", color: colors.white, marginTop: spacing.sm },
  phone: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  body: { padding: spacing.md },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: { fontSize: 14, color: colors.textSecondary },
  value: { fontSize: 14, fontWeight: "600", color: colors.text },
  about: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginVertical: spacing.lg,
  },
});
