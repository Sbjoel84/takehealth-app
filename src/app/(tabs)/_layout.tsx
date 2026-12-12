import { Tabs } from "expo-router/js-tabs";
import {
  HeartPulse,
  House,
  Search,
  ShoppingBag,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "@/components/icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, useColors } from "@/theme";

/** Home is the first tab shown, including straight after signing in. */
export const unstable_settings = { anchor: "dashboard" };

const TABS: { name: string; title: string; icon: LucideIcon }[] = [
  { name: "dashboard", title: "Home", icon: House },
  { name: "find-care", title: "Find care", icon: Search },
  { name: "products", title: "Products", icon: ShoppingBag },
  { name: "assessment", title: "Assess", icon: Stethoscope },
  { name: "my-health", title: "My health", icon: HeartPulse },
  { name: "profile", title: "Profile", icon: UserRound },
];

export default function TabsLayout() {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15 },
        tabBarStyle: {
          height: 60 + bottom,
          paddingTop: 4,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      {TABS.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
