import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Updates from "expo-updates";
import type { CustomerSession, CustomerMe } from "shared";
import { changePin, getProfile, updateAvatar } from "../api";
import { validatePin } from "../lib/pin";
import { colors, radius, spacing } from "../theme";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PasswordInput } from "../components/PasswordInput";

export function ProfileScreen({
  customer,
  onLogout,
}: {
  customer: CustomerSession;
  onLogout: () => void;
}) {
  const [profile, setProfile] = useState<CustomerMe | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [updateBusy, setUpdateBusy] = useState(false);

  const load = useCallback(() => {
    getProfile()
      .then(setProfile)
      .catch(() => {
        // Keep the session copy on screen; settings still work once a
        // request succeeds (a dead session surfaces via the next call).
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const name = profile?.name ?? customer.name;
  const phone = profile?.phone ?? customer.phone;
  const avatar = profile?.avatar ?? null;

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  async function handleChangePhoto() {
    if (photoBusy) return;
    setPhotoBusy(true);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Permission needed",
          "Allow photo access in your settings to choose a profile picture."
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) return;

      const dataUri = `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`;
      const updated = await updateAvatar(dataUri);
      setProfile((prev) =>
        prev ? { ...prev, avatar: updated.avatar } : prev
      );
    } catch (err) {
      Alert.alert(
        "Could not update photo",
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleChangePin() {
    setPinMsg(null);
    if (newPin !== confirmPin) {
      setPinMsg({ ok: false, text: "PINs do not match" });
      return;
    }
    setPinBusy(true);
    try {
      await changePin(currentPin, newPin);
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      setPinMsg({ ok: true, text: "PIN updated — use it next time you sign in" });
    } catch (err) {
      setPinMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not change PIN",
      });
    } finally {
      setPinBusy(false);
    }
  }

  const pinError = validatePin(newPin);
  const liveProblem =
    newPin.length === 4 && pinError
      ? pinError
      : confirmPin.length > 0 && newPin !== confirmPin
        ? "PINs do not match"
        : null;
  // Server/submit messages win over the live ones.
  const shownMsg = pinMsg ?? (liveProblem ? { ok: false, text: liveProblem } : null);
  const canSavePin =
    currentPin.length > 0 && pinError === null && newPin === confirmPin && !pinBusy;

  async function handleCheckUpdates() {
    if (updateBusy) return;
    setUpdateBusy(true);
    try {
      const res = await Updates.checkForUpdateAsync();
      if (res.isAvailable) {
        await Updates.fetchUpdateAsync();
        setUpdateBusy(false);
        // Reloads into the freshly downloaded bundle — nothing after this runs.
        await Updates.reloadAsync();
        return;
      }
      Alert.alert("Up to date", "You're running the latest version.");
    } catch (err) {
      Alert.alert(
        "Couldn't check for updates",
        err instanceof Error ? err.message : "Try again later."
      );
    }
    setUpdateBusy(false);
  }

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString()
    : null;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        {avatar ? (
          <Image source={{ uri: avatar }} style={styles.avatarImg} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        )}
        <Pressable onPress={handleChangePhoto} disabled={photoBusy} hitSlop={8}>
          <Text style={styles.changePhoto}>
            {photoBusy ? "Updating…" : avatar ? "Change photo" : "Add photo"}
          </Text>
        </Pressable>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.phone}>{phone}</Text>
      </View>

      <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.body}>
        <Card>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Phone</Text>
            <Text style={styles.value}>{phone}</Text>
          </View>
          {!!profile?.district && (
            <View style={styles.row}>
              <Text style={styles.label}>District</Text>
              <Text style={styles.value}>{profile.district}</Text>
            </View>
          )}
          {!!profile?.address && (
            <View style={styles.row}>
              <Text style={styles.label}>Address</Text>
              <Text style={styles.value}>{profile.address}</Text>
            </View>
          )}
          {memberSince && (
            <View style={[styles.row, styles.rowLast]}>
              <Text style={styles.label}>Member since</Text>
              <Text style={styles.value}>{memberSince}</Text>
            </View>
          )}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Change PIN</Text>
          <Text style={styles.sectionHelp}>
            Your 4-digit PIN signs you in to the app.
          </Text>
          <PasswordInput
            label="Current PIN"
            value={currentPin}
            onChangeText={setCurrentPin}
            placeholder="Current PIN or password"
            textContentType="none"
          />
          <PasswordInput
            label="New PIN"
            value={newPin}
            onChangeText={(t) => setNewPin(t.replace(/[^0-9]/g, ""))}
            placeholder="4 digits"
            keyboardType="number-pad"
            maxLength={4}
            textContentType="none"
          />
          <PasswordInput
            label="Confirm new PIN"
            value={confirmPin}
            onChangeText={(t) => setConfirmPin(t.replace(/[^0-9]/g, ""))}
            placeholder="Re-enter new PIN"
            keyboardType="number-pad"
            maxLength={4}
            textContentType="none"
          />
          {shownMsg && (
            <Text style={[styles.pinMsg, { color: shownMsg.ok ? colors.green : colors.danger }]}>
              {shownMsg.text}
            </Text>
          )}
          <Button
            title="Save PIN"
            onPress={handleChangePin}
            loading={pinBusy}
            disabled={!canSavePin}
          />
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>App</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Version</Text>
            <Text style={styles.value}>{Updates.runtimeVersion ?? "—"}</Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.label}>Running</Text>
            <Text style={styles.value}>
              {Updates.isEmbeddedLaunch
                ? "Built-in copy"
                : `Update ${(Updates.updateId ?? "").slice(0, 8)}`}
            </Text>
          </View>
          <Button
            title="Check for updates"
            variant="secondary"
            loading={updateBusy}
            onPress={handleCheckUpdates}
          />
        </Card>

        <Text style={styles.about}>
          ESCOM Prepaid App — Prototype Phase.{"\n"}
          Tokens generated here are fake and will not work on real meters.
        </Text>

        <Button title="Sign out" variant="danger" onPress={onLogout} />
      </ScrollView>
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
  avatarImg: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.gold,
  },
  avatarText: { fontSize: 26, fontWeight: "800", color: colors.greenDark },
  changePhoto: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: "600",
    color: colors.gold,
  },
  name: { fontSize: 20, fontWeight: "800", color: colors.white, marginTop: spacing.xs },
  phone: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  bodyScroll: { flex: 1 },
  body: { padding: spacing.md, paddingBottom: spacing.xl },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  sectionHelp: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 14, color: colors.textSecondary },
  value: { fontSize: 14, fontWeight: "600", color: colors.text },
  pinMsg: {
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  about: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginVertical: spacing.lg,
  },
});
