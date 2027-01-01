import { useEffect, useState, useCallback, type ReactNode } from "react";
import { ActivityIndicator, Pressable, View, StyleSheet, Text } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Updates from "expo-updates";
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import type { CustomerSession } from "shared";
import { getCustomer, getToken, clearSession } from "./src/lib/auth";
import { AuthScreen } from "./src/screens/AuthScreen";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { colors, radius, spacing } from "./src/theme";

type AuthState = "loading" | "signedOut" | "signedIn";

/**
 * Shown once an OTA update has finished downloading. The update itself only
 * applies on a restart, so give the user a one-tap way to do that instead of
 * waiting for them to kill the app from recents.
 */
function UpdateBanner() {
  const { isUpdatePending } = Updates.useUpdates();
  const [dismissed, setDismissed] = useState(false);
  const insets = useSafeAreaInsets();

  if (!isUpdatePending || dismissed) return null;

  return (
    <View
      style={[styles.updateBanner, { bottom: insets.bottom + 76 }]}
      accessibilityRole="alert"
    >
      <Text style={styles.updateText}>New version ready</Text>
      <Pressable
        style={styles.updateBtn}
        onPress={() => {
          Updates.reloadAsync().catch(() => setDismissed(true));
        }}
      >
        <Text style={styles.updateBtnText}>Restart now</Text>
      </Pressable>
      <Pressable
        hitSlop={10}
        onPress={() => setDismissed(true)}
        accessibilityLabel="Dismiss update banner"
      >
        <X size={18} color={colors.white} />
      </Pressable>
    </View>
  );
}

export default function App() {
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [customer, setCustomer] = useState<CustomerSession | null>(null);

  useEffect(() => {
    (async () => {
      const [token, cust] = await Promise.all([getToken(), getCustomer()]);
      if (token && cust) {
        setCustomer(cust);
        setAuthState("signedIn");
      } else {
        setAuthState("signedOut");
      }
    })();
  }, []);

  const handleLoggedIn = useCallback(() => {
    getCustomer().then((cust) => {
      if (cust) {
        setCustomer(cust);
        setAuthState("signedIn");
      }
    });
  }, []);

  const handleLogout = useCallback(async () => {
    await clearSession();
    setCustomer(null);
    setAuthState("signedOut");
  }, []);

  const handleSessionExpired = useCallback(() => {
    setCustomer(null);
    setAuthState("signedOut");
  }, []);

  // SafeAreaProvider feeds the bottom tab bar its insets — without it the
  // bar sits flush against the Android system navigation and the last tab
  // (Profile) is covered by the system buttons.
  let content: ReactNode;
  if (authState === "loading") {
    content = (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  } else if (authState === "signedOut" || !customer) {
    content = (
      <>
        <AuthScreen onLoggedIn={handleLoggedIn} />
        <StatusBar style="light" />
      </>
    );
  } else {
    content = (
      <>
        <RootNavigator
          customer={customer}
          onSessionExpired={handleSessionExpired}
          onLogout={handleLogout}
        />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {content}
      <UpdateBanner />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  updateBanner: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.greenDark,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 50,
  },
  updateText: { flex: 1, color: colors.white, fontWeight: "700", fontSize: 14 },
  updateBtn: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  updateBtnText: { color: colors.green, fontWeight: "800", fontSize: 13 },
});
