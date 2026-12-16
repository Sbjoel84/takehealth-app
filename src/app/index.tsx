import { useEffect, useRef, useState } from "react";
import { FlatList, View, useWindowDimensions } from "react-native";
import { Redirect, router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, ClipboardList, HeartPulse, MapPin } from "@/components/icons";
import { Logo } from "@/components/brand";
import { Button, IconTile, LinkText, Txt } from "@/components/ui";
import { store, useStore } from "@/lib/store";
import { createStyles, radius, useColors } from "@/theme";

const SLIDES = [
  {
    icon: MapPin,
    title: "Not just the nearest hospital. The right one.",
    body: "Tell us your concern once. TakeHealth matches it to facilities by specialty, tests, equipment, cost and availability.",
  },
  {
    icon: HeartPulse,
    title: "Your health information, in one place.",
    body: "A guided assessment, your readings and your medical profile, kept together and ready when you need them.",
  },
  {
    icon: ClipboardList,
    title: "Know where to go. Know what to bring.",
    body: "Prepare a health summary for your visit, and share only what you agree to share.",
  },
];

export default function Index() {
  const { session, onboarded } = useStore();
  // Read once: finishing onboarding opens sign-up itself and must not trigger this redirect.
  const [returning] = useState(onboarded);
  if (session) return <Redirect href="/dashboard" />;
  if (returning) return <Redirect href="/sign-in" />;
  return <Onboarding />;
}

function Onboarding() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    store.completeOnboarding();
    router.replace("/sign-up");
  };

  return (
    <LinearGradient
      colors={[colors.secondary, colors.background, colors.leafSoft]}
      locations={[0, 0.55, 1]}
      style={{ flex: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}
    >
      <View style={styles.hero}>
        <View style={styles.logoArea}>
          <PulseRing />
          <Animated.View entering={ZoomIn.duration(600)} style={styles.logoTile}>
            <Logo height={62} />
          </Animated.View>
        </View>
        <Animated.View
          entering={FadeIn.delay(450).duration(500)}
          style={{ alignItems: "center", gap: 6 }}
        >
          <Txt v="heading" style={{ textAlign: "center", maxWidth: 300 }}>
            Your health journey starts with finding the right care.
          </Txt>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInDown.delay(800).duration(500)}>
        <FlatList
          ref={list}
          data={SLIDES}
          keyExtractor={(s) => s.title}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          scrollEventThrottle={32}
          renderItem={({ item }) => (
            <View style={{ width, paddingHorizontal: 20, paddingVertical: 6 }}>
              <View style={styles.slide}>
                <IconTile icon={item.icon} />
                <Txt v="heading">{item.title}</Txt>
                <Txt v="muted">{item.body}</Txt>
              </View>
            </View>
          )}
        />
        <View
          accessible
          accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
          style={styles.dots}
        >
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <View style={styles.actions}>
          {last ? null : <Button title="Skip" variant="outline" onPress={finish} />}
          <Button
            title={last ? "Get started" : "Next"}
            iconRight={ArrowRight}
            style={{ flex: 1 }}
            onPress={() => (last ? finish() : list.current?.scrollToIndex({ index: index + 1 }))}
          />
        </View>
        <View style={{ alignItems: "center", marginTop: 14 }}>
          <LinkText title="Find a verified facility" onPress={() => router.push("/directory")} />
        </View>
        <Txt v="caption" style={{ textAlign: "center", marginTop: 14 }}>
          Test version · the facilities listed are samples
        </Txt>
      </Animated.View>
    </LinearGradient>
  );
}

/** Soft ring behind the logo. Stays still when the device asks for reduced motion. */
function PulseRing() {
  const styles = useStyles();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
  }, [progress]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - progress.value),
    transform: [{ scale: 0.8 + progress.value * 0.7 }],
  }));
  return <Animated.View style={[styles.ring, ring]} />;
}

const useStyles = createStyles((colors) => ({
  hero: { flex: 1, alignItems: "center", justifyContent: "center", gap: 28, paddingHorizontal: 24 },
  logoArea: { width: 150, height: 150, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.leaf,
  },
  logoTile: {
    paddingHorizontal: 22,
    paddingVertical: 28,
    borderRadius: 32,
    backgroundColor: colors.card,
    boxShadow: "0 10px 30px -10px rgba(20, 40, 30, 0.25)",
  },
  slide: {
    gap: 10,
    minHeight: 206,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginVertical: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.inputBorder },
  dotActive: { width: 24, backgroundColor: colors.primary },
  actions: { flexDirection: "row", gap: 10, paddingHorizontal: 20 },
}));
