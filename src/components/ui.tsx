import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import * as Haptics from "expo-haptics";
import { CircleAlert, Info, type LucideIcon } from "@/components/icons";
import type { AppointmentStatus, MatchLabel } from "@/data/types";
import { isSample, useStore } from "@/lib/store";
import { createStyles, fonts, radius, useColors, useMode, type Colors } from "@/theme";

/* ---------------- text ---------------- */

const useTextStyles = createStyles((colors) => ({
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, color: colors.foreground },
  heading: { fontFamily: fonts.display, fontSize: 17, lineHeight: 24, color: colors.foreground },
  section: {
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.foreground,
  },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.foreground },
  strong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.foreground },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.mutedForeground },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.mutedForeground,
  },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.foreground },
  link: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: colors.primary },
}));

export function Txt({
  v = "body",
  style,
  ...rest
}: TextProps & { v?: keyof ReturnType<typeof useTextStyles> }) {
  const textStyles = useTextStyles();
  const heading = v === "title" || v === "heading" || v === "section";
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      {...rest}
      style={[textStyles[v], style]}
    />
  );
}

/* ---------------- buttons ---------------- */

type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "destructive" | "destructiveGhost";

const buttonColors = (
  colors: Colors,
): Record<ButtonVariant, { bg: string; pressed: string; fg: string; border?: string }> => ({
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary },
  secondary: { bg: colors.secondary, pressed: colors.leafSoft, fg: colors.primary },
  outline: {
    bg: colors.card,
    pressed: colors.secondary,
    fg: colors.foreground,
    border: colors.inputBorder,
  },
  ghost: { bg: "transparent", pressed: colors.secondary, fg: colors.primary },
  destructive: {
    bg: colors.destructive,
    pressed: colors.destructivePressed,
    fg: colors.onDestructive,
  },
  destructiveGhost: { bg: "transparent", pressed: colors.destructiveSoft, fg: colors.destructive },
});

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  disabled,
  loading,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  const styles = useStyles();
  const c = buttonColors(colors)[variant];
  const off = disabled || loading;
  const iconSize = size === "sm" ? 16 : 18;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        { backgroundColor: pressed ? c.pressed : c.bg },
        c.border ? { borderWidth: 1, borderColor: c.border } : null,
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={c.fg} />
      ) : Icon ? (
        <Icon size={iconSize} color={c.fg} />
      ) : null}
      <Text style={[styles.buttonText, size === "sm" && { fontSize: 14 }, { color: c.fg }]}>
        {title}
      </Text>
      {IconRight ? <IconRight size={iconSize} color={c.fg} /> : null}
    </Pressable>
  );
}

export function LinkText({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12}>
      <Txt v="link">{title}</Txt>
    </Pressable>
  );
}

export function Chip({
  label,
  active = false,
  onPress,
  role = "button",
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  role?: "button" | "radio" | "checkbox";
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === "button" ? { selected: active } : { checked: active }}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        pressed && !active && { backgroundColor: colors.secondary },
        active && { backgroundColor: colors.primary, borderColor: colors.primary },
      ]}
    >
      <Text style={[styles.chipText, active && { color: colors.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

/** Single-choice chip group. */
export function ChipSelect<T extends string | number | null>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {options.map((o) => (
        <Chip
          key={String(o.value)}
          role="radio"
          label={o.label}
          active={o.value === value}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

export function Wrap({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return <View style={styles.wrap}>{children}</View>;
}

/* ---------------- containers ---------------- */

export function Card({
  title,
  action,
  style,
  children,
}: {
  title?: string;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.cardHeader}>
          <Txt v="section" style={{ flexShrink: 1 }}>
            {title}
          </Txt>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Set `real` on pages whose content is genuine even when the rest of the app shows samples. */
export function PageHeader({
  title,
  subtitle,
  real = false,
}: {
  title: string;
  subtitle?: string;
  real?: boolean;
}) {
  const styles = useStyles();
  const sample = isSample(useStore());
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.pageHeader}>
        <Txt v="title" style={{ flex: 1 }}>
          {title}
        </Txt>
        {sample && !real ? <DemoTag /> : null}
      </View>
      {subtitle ? <Txt v="muted">{subtitle}</Txt> : null}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <IconTile icon={icon} round />
      <Txt v="heading" style={{ textAlign: "center", marginTop: 8 }}>
        {title}
      </Txt>
      <Txt v="muted" style={{ textAlign: "center", maxWidth: 300 }}>
        {body}
      </Txt>
      {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
    </View>
  );
}

export function IconTile({ icon: Icon, round }: { icon: LucideIcon; round?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={[styles.iconTile, round && { borderRadius: radius.full }]}>
      <Icon size={22} color={colors.primary} />
    </View>
  );
}

const noticeTones = (colors: Colors) => ({
  info: { bg: colors.leafSoft, border: colors.leafBorder, fg: colors.accentForeground },
  warning: { bg: colors.amberSoft, border: colors.amberBorder, fg: colors.amber },
  error: {
    bg: colors.destructiveSoft,
    border: colors.destructiveBorder,
    fg: colors.onDestructiveSoft,
  },
});

export function Notice({
  tone = "info",
  children,
  action,
}: {
  tone?: keyof ReturnType<typeof noticeTones>;
  children: ReactNode;
  action?: ReactNode;
}) {
  const colors = useColors();
  const styles = useStyles();
  const textStyles = useTextStyles();
  const t = noticeTones(colors)[tone];
  const Icon = tone === "info" ? Info : CircleAlert;
  return (
    <View
      accessibilityLiveRegion={tone === "error" ? "assertive" : "none"}
      style={[styles.notice, { backgroundColor: t.bg, borderColor: t.border }]}
    >
      <Icon size={18} color={t.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[textStyles.caption, { fontFamily: fonts.semibold, color: t.fg }]}>
          {children}
        </Text>
        {action}
      </View>
    </View>
  );
}

/* ---------------- pills ---------------- */

const pillTones = (colors: Colors) => ({
  primary: { bg: colors.primary, fg: colors.onPrimary },
  soft: { bg: colors.leafSoft, fg: colors.accentForeground },
  muted: { bg: colors.muted, fg: colors.mutedForeground },
  amber: { bg: colors.amberSoft, fg: colors.amber },
});
type PillTone = keyof ReturnType<typeof pillTones>;

export function Pill({ label, tone = "muted" }: { label: string; tone?: PillTone }) {
  const colors = useColors();
  const styles = useStyles();
  const t = pillTones(colors)[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

/** Marks fictional data, so it is never mistaken for real. */
export const DemoTag = () => <Pill label="Demo data" tone="soft" />;

const matchPills: Record<MatchLabel, [string, PillTone]> = {
  strong: ["Strong match", "primary"],
  alternative: ["Alternative", "soft"],
  availability_unconfirmed: ["Availability unconfirmed", "amber"],
};
export function MatchPill({ label }: { label: MatchLabel }) {
  const [text, tone] = matchPills[label];
  return <Pill label={text} tone={tone} />;
}

const statusPills: Record<AppointmentStatus, [string, PillTone]> = {
  draft: ["Draft", "muted"],
  requested: ["Requested", "soft"],
  awaiting_confirmation: ["Awaiting confirmation", "amber"],
  confirmed: ["Confirmed", "primary"],
  rescheduled: ["New time requested", "amber"],
  cancelled: ["Cancelled", "muted"],
  completed: ["Completed", "soft"],
};
export function StatusPill({ status }: { status: AppointmentStatus }) {
  const [text, tone] = statusPills[status];
  return <Pill label={text} tone={tone} />;
}

/* ---------------- form field ---------------- */

export function Field({
  label,
  error,
  hint,
  style,
  ...input
}: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  const mode = useMode();
  const colors = useColors();
  const styles = useStyles();
  const textStyles = useTextStyles();
  return (
    <View style={{ gap: 6 }}>
      <Txt v="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.placeholder}
        keyboardAppearance={mode}
        {...input}
        style={[
          styles.input,
          input.multiline && { minHeight: 96, textAlignVertical: "top" },
          error ? { borderColor: colors.destructive } : null,
          style,
        ]}
      />
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[textStyles.caption, { color: colors.destructive }]}
        >
          {error}
        </Text>
      ) : hint ? (
        <Txt v="caption">{hint}</Txt>
      ) : null}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  button: {
    minHeight: 50,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonSm: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md },
  buttonText: { fontFamily: fonts.bold, fontSize: 15.5, flexShrink: 1, textAlign: "center" },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.card,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.foreground },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    boxShadow: "0 8px 24px -12px rgba(20, 40, 30, 0.14)",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  pageHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  empty: {
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.inputBorder,
    borderRadius: radius.xl,
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  notice: { flexDirection: "row", gap: 10, borderWidth: 1, borderRadius: radius.lg, padding: 12 },
  pill: {
    alignSelf: "flex-start",
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillText: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 16 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.foreground,
  },
}));
