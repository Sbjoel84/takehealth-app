import { useEffect, useState } from "react";
import { AccessibilityInfo, Text } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createStyles, fonts, radius } from "@/theme";

let show: ((message: string) => void) | undefined;

/** Brief confirmation, also announced to screen readers. */
export function toast(message: string) {
  show?.(message);
  AccessibilityInfo.announceForAccessibility(message);
}

export function ToastHost() {
  const styles = useStyles();
  const [current, setCurrent] = useState<{ id: number; message: string } | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    show = (message) => {
      clearTimeout(timer);
      setCurrent({ id: Date.now(), message });
      timer = setTimeout(() => setCurrent(null), 3200);
    };
    return () => {
      clearTimeout(timer);
      show = undefined;
    };
  }, []);

  if (!current) return null;
  return (
    <Animated.View
      key={current.id}
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(180)}
      style={[styles.toast, { top: insets.top + 10 }]}
    >
      <Text style={styles.text}>{current.message}</Text>
    </Animated.View>
  );
}

const useStyles = createStyles((colors) => ({
  toast: {
    position: "absolute",
    pointerEvents: "none",
    alignSelf: "center",
    maxWidth: "90%",
    backgroundColor: colors.foreground,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.background,
    textAlign: "center",
  },
}));
