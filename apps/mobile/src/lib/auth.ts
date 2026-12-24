import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CustomerSession } from "shared";

const TOKEN_KEY = "escom_customer_token";
const CUSTOMER_KEY = "escom_customer";

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function getCustomer(): Promise<CustomerSession | null> {
  const raw = await AsyncStorage.getItem(CUSTOMER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CustomerSession;
  } catch {
    return null;
  }
}

export async function saveSession(token: string, customer: CustomerSession): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
  await AsyncStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, CUSTOMER_KEY]);
}
