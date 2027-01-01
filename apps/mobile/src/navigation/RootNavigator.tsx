import { Alert, Pressable, StyleSheet } from "react-native";
import { ChevronLeft, Home as HomeIcon, LogOut, Receipt, User, Zap } from "lucide-react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { CustomerSession } from "shared";
import { colors, spacing } from "../theme";
import { HomeScreen } from "../screens/HomeScreen";
import { MetersScreen } from "../screens/MetersScreen";
import { ClaimMeterScreen } from "../screens/ClaimMeterScreen";
import { BuyScreen } from "../screens/BuyScreen";
import { TokenScreen } from "../screens/TokenScreen";
import { RechargeScreen } from "../screens/RechargeScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import type { MainTabParamList, RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons: Record<keyof MainTabParamList, typeof HomeIcon> = {
  Home: HomeIcon,
  Meters: Zap,
  History: Receipt,
  Profile: User,
};

function SignOutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <Pressable
      hitSlop={8}
      accessibilityLabel="Sign out"
      onPress={() =>
        Alert.alert("Sign out", "Are you sure you want to sign out?", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out", style: "destructive", onPress: onLogout },
        ])
      }
      style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
    >
      <LogOut size={20} color={colors.white} strokeWidth={2.2} />
    </Pressable>
  );
}

function BackToHomeButton({ onBack }: { onBack: () => void }) {
  return (
    <Pressable
      hitSlop={8}
      onPress={onBack}
      accessibilityLabel="Back to home"
      style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
    >
      <ChevronLeft size={26} color={colors.white} strokeWidth={2.5} />
    </Pressable>
  );
}

function MainTabs({
  customer,
  onSessionExpired,
  onLogout,
}: {
  customer: CustomerSession;
  onSessionExpired: () => void;
  onLogout: () => void;
}) {
  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerStyle: { backgroundColor: colors.green },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700" },
        headerLeft:
          route.name === "Home"
            ? () => null
            : () => <BackToHomeButton onBack={() => navigation.navigate("Home")} />,
        headerRight: () => <SignOutButton onLogout={onLogout} />,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.textSecondary,
        // No explicit height here: a fixed height overrides the bottom safe
        // area inset, which pushed the bar under the Android system nav.
        tabBarStyle: {
          paddingTop: 6,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarIcon: ({ focused, color }) => {
          const Icon = tabIcons[route.name];
          return <Icon size={22} color={color} strokeWidth={focused ? 2.4 : 2} />;
        },
      })}
    >
      <Tab.Screen name="Home" options={{ title: "Home" }}>
        {(props) => (
          <HomeScreen
            navigation={props.navigation}
            customerName={customer.name}
            onSessionExpired={onSessionExpired}
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Meters" options={{ title: "My Meters" }}>
        {(props) => (
          <MetersScreen navigation={props.navigation} onSessionExpired={onSessionExpired} />
        )}
      </Tab.Screen>
      <Tab.Screen name="History" options={{ title: "History" }}>
        {(props) => (
          <HistoryScreen navigation={props.navigation} onSessionExpired={onSessionExpired} />
        )}
      </Tab.Screen>
      <Tab.Screen name="Profile" options={{ title: "Profile" }}>
        {() => <ProfileScreen customer={customer} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export function RootNavigator({
  customer,
  onSessionExpired,
  onLogout,
}: {
  customer: CustomerSession;
  onSessionExpired: () => void;
  onLogout: () => void;
}) {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.green },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: "700" },
          headerRight: () => <SignOutButton onLogout={onLogout} />,
        }}
      >
        <Stack.Screen name="Main" options={{ headerShown: false }}>
          {() => (
            <MainTabs
              customer={customer}
              onSessionExpired={onSessionExpired}
              onLogout={onLogout}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="ClaimMeter"
          options={{ title: "Link Meter", presentation: "modal" }}
        >
          {(props) => <ClaimMeterScreen {...props} onSessionExpired={onSessionExpired} />}
        </Stack.Screen>
        <Stack.Screen name="Buy" options={{ title: "Buy Electricity" }}>
          {(props) => <BuyScreen {...props} onSessionExpired={onSessionExpired} />}
        </Stack.Screen>
        <Stack.Screen
          name="Token"
          options={{ title: "Your Token", presentation: "modal" }}
        >
          {(props) => <TokenScreen {...props} />}
        </Stack.Screen>
        <Stack.Screen
          name="Recharge"
          options={{ title: "Recharge", presentation: "modal" }}
        >
          {(props) => <RechargeScreen {...props} onSessionExpired={onSessionExpired} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  headerBtn: { paddingHorizontal: spacing.md, paddingVertical: 4 },
  backBtn: { paddingLeft: spacing.xs, paddingRight: spacing.sm },
});
