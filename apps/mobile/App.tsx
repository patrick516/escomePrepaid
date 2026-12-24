import { useEffect, useState, useCallback } from "react";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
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

  if (authState === "loading") {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  if (authState === "signedOut" || !customer) {
    return (
      <>
        <AuthScreen onLoggedIn={handleLoggedIn} />
        <StatusBar style="light" />
      </>
    );
  }

  return (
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

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
