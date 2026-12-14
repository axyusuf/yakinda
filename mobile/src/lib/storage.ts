import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Token telefonda şifreli anahtar zincirinde (SecureStore); web önizlemesinde localStorage'da tutulur.
const web = Platform.OS === "web";

export async function getItem(key: string): Promise<string | null> {
  if (web) return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

export async function setItem(key: string, value: string | null): Promise<void> {
  if (web) {
    if (typeof localStorage === "undefined") return;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}
