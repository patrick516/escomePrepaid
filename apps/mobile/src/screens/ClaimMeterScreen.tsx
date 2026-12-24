import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { MeterLookup } from "shared";
import { claimMeter, lookupMeter, UnauthorizedError } from "../api";
import { colors, spacing } from "../theme";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import type { RootStackParamList } from "../navigation/types";

export function ClaimMeterScreen({
  navigation,
  onSessionExpired,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  onSessionExpired: () => void;
}) {
  const [meterNumber, setMeterNumber] = useState("");
  const [lookup, setLookup] = useState<MeterLookup | null>(null);
  const [checking, setChecking] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleCheck() {
    setChecking(true);
    setError(null);
    setLookup(null);
    try {
      const result = await lookupMeter(meterNumber.trim());
      setLookup(result);
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setChecking(false);
    }
  }

  async function handleClaim() {
    setClaiming(true);
    setError(null);
    try {
      await claimMeter(meterNumber.trim());
      setDone(true);
    } catch (err) {
      if (err instanceof UnauthorizedError) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Claim failed");
    } finally {
      setClaiming(false);
    }
  }

  if (done) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Card style={styles.successCard}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>Meter linked!</Text>
          <Text style={styles.successBody}>
            {lookup?.customerName}’s meter {meterNumber} is now on your account. You can buy
            electricity for it right away.
          </Text>
          <Button
            title="Buy electricity"
            onPress={() =>
              navigation.navigate("Buy")
            }
            style={{ marginTop: spacing.md }}
          />
          <Button
            title="Back to meters"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={{ marginTop: spacing.sm }}
          />
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Link your meter</Text>
      <Text style={styles.subheading}>
        Enter the meter number printed on your ESCOM meter or bill. Only meters already
        provisioned by ESCOM can be linked.
      </Text>

      <Card>
        <Input
          label="Meter number"
          value={meterNumber}
          onChangeText={(t) => {
            setMeterNumber(t);
            setLookup(null);
            setError(null);
          }}
          placeholder="e.g. 7776665554"
          keyboardType="number-pad"
          maxLength={12}
        />

        {!lookup && (
          <Button
            title="Check meter"
            onPress={handleCheck}
            loading={checking}
            disabled={meterNumber.trim().length < 4}
          />
        )}

        {lookup && (
          <View>
            <View style={styles.lookupRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lookupLabel}>Name on ESCOM record</Text>
                <Text style={styles.lookupName}>{lookup.customerName}</Text>
                <Text style={styles.lookupMeta}>
                  {lookup.region} Region
                  {lookup.accountNumber ? ` · A/C ${lookup.accountNumber}` : ""}
                </Text>
              </View>
              <Badge
                label={lookup.alreadyClaimed ? "Linked" : "Available"}
                tone={lookup.alreadyClaimed ? "success" : "pending"}
              />
            </View>

            <Text style={styles.note}>
              Confirm this is your meter. The name above comes from ESCOM’s record, not from
              anything you typed.
            </Text>

            <Button
              title={lookup.alreadyClaimed ? "Already linked" : "Link this meter"}
              onPress={handleClaim}
              loading={claiming}
              disabled={lookup.alreadyClaimed}
            />
            <Button
              title="Use a different number"
              variant="ghost"
              onPress={() => {
                setLookup(null);
                setMeterNumber("");
              }}
              style={{ marginTop: spacing.sm }}
            />
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  heading: { fontSize: 22, fontWeight: "800", color: colors.text },
  subheading: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  lookupRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: colors.greenLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  lookupLabel: { fontSize: 12, color: colors.textSecondary },
  lookupName: { fontSize: 18, fontWeight: "700", color: colors.greenDark, marginTop: 2 },
  lookupMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  note: { fontSize: 13, color: colors.textSecondary, lineHeight: 18, marginBottom: spacing.md },
  error: { color: colors.danger, marginTop: spacing.sm, fontSize: 14 },
  successCard: { alignItems: "center", paddingVertical: spacing.xl },
  successIcon: { fontSize: 48 },
  successTitle: { fontSize: 22, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
  successBody: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginTop: spacing.sm,
  },
});
