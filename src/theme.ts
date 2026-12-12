/** TakeHealth design tokens: hex equivalents of the web app's oklch palette. */
export const colors = {
  background: "#fafcf7",
  foreground: "#0f1f37",
  card: "#ffffff",
  primary: "#246131",
  primaryPressed: "#1b4d26",
  onPrimary: "#f8fcf5",
  secondary: "#ebf4e2",
  onSecondary: "#133c1f",
  muted: "#f0f2ec",
  mutedForeground: "#586474",
  accentForeground: "#033816",
  destructive: "#d01d21",
  destructiveSoft: "#fdeeee",
  leaf: "#8cb93c",
  leafSoft: "#e8f7d3",
  leafBorder: "#cfe3ac",
  border: "#e3e8df",
  inputBorder: "#c9d1c4",
  amber: "#78350f",
  amberSoft: "#fef3c7",
  /** Chart series, validated for colour-vision deficiency on a white surface. */
  series1: "#1f7a3a",
  series2: "#2a78d6",
} as const;

export const fonts = {
  regular: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  display: "Sora_700Bold",
} as const;

export const radius = { md: 12, lg: 16, xl: 22, full: 999 } as const;
