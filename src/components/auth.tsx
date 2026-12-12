import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Logo } from "@/components/brand";
import { LinkText, Txt } from "@/components/ui";
import { useColors } from "@/theme";

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={[colors.secondary, colors.background, colors.leafSoft]}
      locations={[0, 0.55, 1]}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            width: "100%",
            maxWidth: 480,
            alignSelf: "center",
            paddingHorizontal: 24,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 24,
            gap: 16,
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 8 }}>
            <Logo height={46} />
          </View>
          <View style={{ gap: 4 }}>
            <Txt v="title">{title}</Txt>
            <Txt v="muted">{subtitle}</Txt>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

export function AuthPrompt({
  text,
  link,
  onPress,
}: {
  text: string;
  link: string;
  onPress: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: 6,
        marginTop: 4,
      }}
    >
      <Txt v="muted">{text}</Txt>
      <LinkText title={link} onPress={onPress} />
    </View>
  );
}
