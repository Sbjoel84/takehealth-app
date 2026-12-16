import { useCallback, type ReactNode } from "react";
import { ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Notice } from "@/components/ui";
import type { useLoad } from "@/lib/market";
import { useColors } from "@/theme";

/** Shows what `useLoad` fetched, a spinner while it is on its way, or why it failed. */
export function Loaded<T>({
  state,
  children,
}: {
  state: ReturnType<typeof useLoad<T>>;
  children: (data: T) => ReactNode;
}) {
  const colors = useColors();
  // Coming back from the payment page, or from another screen, shows the latest.
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  if (state.problem) {
    return (
      <Notice
        tone="error"
        action={
          <Button size="sm" variant="outline" title="Try again" onPress={() => void reload()} />
        }
      >
        {state.problem}
      </Notice>
    );
  }
  return state.data ? (
    <>{children(state.data)}</>
  ) : (
    <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
  );
}
