import type { ComponentRef, ReactNode, Ref } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Bell, Moon, Sun, WifiOff, X } from "@/components/icons";
import { Logo } from "@/components/brand";
import { Txt } from "@/components/ui";
import { useOnline } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { createStyles, fonts, useColors, useMode, setMode } from "@/theme";

/** Goes back when there is history, otherwise home (deep links, reloads). */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

function RoundButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.round, pressed && { backgroundColor: colors.leafSoft }]}
    >
      {children}
    </Pressable>
  );
}

function ModeSwitch() {
  const colors = useColors();
  const dark = useMode() === "dark";
  const Icon = dark ? Sun : Moon;
  const other = dark ? "light" : "dark";
  return (
    <RoundButton label={`Switch to ${other} mode`} onPress={() => setMode(other)}>
      <Icon size={20} color={colors.primary} />
    </RoundButton>
  );
}

function NotificationBell() {
  const colors = useColors();
  const styles = useStyles();
  const unread = useStore().notifications.filter((n) => !n.read).length;
  return (
    <RoundButton
      label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      onPress={() => router.push("/notifications")}
    >
      <Bell size={20} color={colors.primary} />
      {unread ? (
        <View style={styles.badge}>
          <Txt allowFontScaling={false} style={styles.badgeText}>
            {unread}
          </Txt>
        </View>
      ) : null}
    </RoundButton>
  );
}

/**
 * Standard screen: header, keyboard-aware scroll area and an optional footer
 * pinned under the content. With `back`, the header shows a title and back button.
 */
export function Screen({
  back,
  footer,
  children,
  scrollRef,
}: {
  back?: string;
  footer?: ReactNode;
  children: ReactNode;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {back ? (
          <>
            <RoundButton label="Go back" onPress={goBack}>
              <ArrowLeft size={20} color={colors.primary} />
            </RoundButton>
            <Txt v="heading" numberOfLines={1} style={{ flex: 1 }}>
              {back}
            </Txt>
          </>
        ) : (
          <>
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <Logo height={24} />
            </View>
            <ModeSwitch />
            <NotificationBell />
          </>
        )}
      </View>
      {online ? null : (
        <View style={styles.offline} accessibilityLiveRegion="polite">
          <WifiOff size={16} color={colors.amber} />
          <Txt v="caption" style={{ color: colors.amber, flex: 1 }}>
            You're offline. Showing what's saved on this phone.
          </Txt>
        </View>
      )}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: 24 + (back && !footer ? insets.bottom : 0) },
          ]}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Full-height modal sheet with a close button. */
export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* iOS page sheets already sit below the status bar. */}
        <View style={[styles.header, { paddingTop: Platform.OS === "ios" ? 16 : insets.top + 8 }]}>
          <Txt v="heading" style={{ flex: 1 }}>
            {title}
          </Txt>
          <RoundButton label="Close" onPress={onClose}>
            <X size={20} color={colors.primary} />
          </RoundButton>
        </View>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: 24 + insets.bottom }]}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/** "Label: value" row used in summaries and profile cards. */
export function Row({ label, value }: { label: string; value?: string | null }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Txt v="muted" style={{ flex: 2, fontFamily: fonts.semibold }}>
        {label}
      </Txt>
      <Txt style={{ flex: 3, textAlign: "right", fontSize: 14 }}>{value || "Not provided"}</Txt>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.destructive,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    color: colors.onDestructive,
  },
  offline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.amberSoft,
  },
  content: { padding: 16, gap: 18, width: "100%", maxWidth: 640, alignSelf: "center" },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 5 },
}));
