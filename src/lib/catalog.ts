import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { applyCatalog, useProducts, type LiveService } from "@/data/products";
import { request } from "@/lib/api";

/**
 * Keeps plans and prices the same as the website's, from GET /api/services. The last copy is
 * kept on the phone, and the one built into the app is used until there is one.
 */
const KEY = "takehealth:v1:catalog";

export async function loadSavedCatalog() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) applyCatalog(JSON.parse(raw) as LiveService[]);
  } catch {
    // Unreadable: the built-in copy is still there.
  }
}

export async function refreshCatalog() {
  try {
    const { services } = await request<{ services: LiveService[] }>("/api/services");
    if (applyCatalog(services)) await AsyncStorage.setItem(KEY, JSON.stringify(services));
  } catch {
    // Offline: keep showing the last known prices. The server sets the price of an order.
  }
}

/** The services on sale, checked for changes whenever the screen opens. */
export function useLiveProducts() {
  useFocusEffect(
    useCallback(() => {
      void refreshCatalog();
    }, []),
  );
  return useProducts();
}
