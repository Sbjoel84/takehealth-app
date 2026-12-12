import { useSyncExternalStore } from "react";
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** TakeHealth design tokens. Screens read them with `useColors` or `createStyles`. */
const light = {
  background: "#fafcf7",
  foreground: "#0f1f37",
  card: "#ffffff",
  primary: "#246131",
  primaryPressed: "#1b4d26",
  onPrimary: "#f8fcf5",
  secondary: "#ebf4e2",
  muted: "#f0f2ec",
  mutedForeground: "#586474",
  placeholder: "#6b7684",
  accentForeground: "#033816",
  destructive: "#d01d21",
  destructivePressed: "#a9161a",
  onDestructive: "#ffffff",
  destructiveSoft: "#fdeeee",
  destructiveBorder: "#f5b5b6",
  onDestructiveSoft: "#8f1215",
  leaf: "#8cb93c",
  leafSoft: "#e8f7d3",
  leafBorder: "#cfe3ac",
  border: "#e3e8df",
  inputBorder: "#c9d1c4",
  amber: "#78350f",
  amberSoft: "#fef3c7",
  amberBorder: "#fcd34d",
  /** Chart series, validated for colour-vision deficiency on each card colour. */
  series1: "#1f7a3a",
  series2: "#2a78d6",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#0e1611",
  foreground: "#e9f0e6",
  card: "#17211a",
  primary: "#7cc68a",
  primaryPressed: "#97d6a2",
  onPrimary: "#0b2212",
  secondary: "#1f2f24",
  muted: "#1e2821",
  mutedForeground: "#a5b2a6",
  placeholder: "#8b988d",
  accentForeground: "#d5edc4",
  destructive: "#f5807f",
  destructivePressed: "#f9a3a2",
  onDestructive: "#2b0506",
  destructiveSoft: "#351819",
  destructiveBorder: "#6b2c2e",
  onDestructiveSoft: "#fbc4c4",
  leaf: "#8cb93c",
  leafSoft: "#25361f",
  leafBorder: "#3f5a30",
  border: "#2a372d",
  inputBorder: "#465749",
  amber: "#f8d58a",
  amberSoft: "#35280f",
  amberBorder: "#6a5019",
  series1: "#3fa35a",
  series2: "#3987e5",
};

const palettes = { light, dark };
export type Mode = keyof typeof palettes;

export const fonts = {
  regular: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  display: "Sora_700Bold",
} as const;

export const radius = { md: 12, lg: 16, xl: 22, full: 999 } as const;

/* ---------------- light or dark, remembered on this phone ---------------- */

const KEY = "takehealth:v1:theme";
let mode: Mode = "light";
const listeners = new Set<() => void>();

function show(next: Mode) {
  mode = next;
  listeners.forEach((l) => l());
}

/** Restores the last choice. Runs behind the splash screen. */
export async function loadTheme() {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved === "light" || saved === "dark") show(saved);
}

export function setMode(next: Mode) {
  show(next);
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getMode = () => mode;

export const useMode = (): Mode => useSyncExternalStore(subscribe, getMode, getMode);
export const useColors = (): Colors => palettes[useMode()];

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Like `StyleSheet.create`, but returns a hook giving the styles for the current mode. */
export function createStyles<T extends NamedStyles<T>>(
  make: (colors: Colors) => T & NamedStyles<T>,
): () => T {
  const made: Partial<Record<Mode, T>> = {};
  return function useStyles() {
    const current = useMode();
    return (made[current] ??= StyleSheet.create(make(palettes[current])));
  };
}
