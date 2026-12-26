import { useEffect, useState, useCallback, type ReactNode } from "react";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import type { CustomerSession } from "shared";
import { getCustomer, getToken, clearSession } from "./src/lib/auth";
import { AuthScreen } from "./src/screens/AuthScreen";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { colors } from "./src/theme";

type AuthState = "loading" | "signedOut" | "signedIn";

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
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>{content}</SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
