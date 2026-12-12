import { useNetInfo } from "@react-native-community/netinfo";

/** False only when the device reports no connection; "unknown" counts as online. */
export function useOnline(): boolean {
  return useNetInfo().isConnected !== false;
}
