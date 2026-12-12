import { Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { colors, fonts } from "@/theme";

/** TakeHealth symbol: a medical cross growing two leaves. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={23} y={21} width={18} height={40} rx={4.5} fill={colors.primary} />
      <Rect x={12} y={32} width={40} height={18} rx={4.5} fill={colors.primary} />
      <Path d="M32 21C31 10 37 4 49 3c1 11-5 17-17 18Z" fill={colors.leaf} />
      <Path d="M31 21C21 21 15 17 14 8c10 0 16 4 17 13Z" fill="#5f9a35" />
    </Svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="TakeHealth"
      style={{ flexDirection: "row", alignItems: "center", gap: size * 0.2 }}
    >
      <LogoMark size={size} />
      <Text
        allowFontScaling={false}
        style={{ fontFamily: fonts.display, fontSize: size * 0.62, color: colors.foreground }}
      >
        Take<Text style={{ color: colors.primary }}>Health</Text>
      </Text>
    </View>
  );
}
