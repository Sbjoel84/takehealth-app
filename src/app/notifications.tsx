import { useCallback } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect, type Href } from "expo-router";
import { Bell } from "@/components/icons";
import { Screen } from "@/components/layout";
import { Button, EmptyState, Pill, Txt } from "@/components/ui";
import type { NotificationItem } from "@/data/types";
import { store, syncNow, useStore } from "@/lib/store";
import { createStyles, radius } from "@/theme";

const TARGETS: Record<NotificationItem["kind"], Href> = {
  appointment: "/appointments",
  record: "/my-health",
  sync: "/my-health",
  system: "/dashboard",
  document: "/documents",
  order: "/orders",
};

export default function Notifications() {
  const styles = useStyles();
  const { notifications } = useStore();
  useFocusEffect(
    useCallback(() => {
      void syncNow();
    }, []),
  );
  const unread = notifications.some((n) => !n.read);

  return (
    <Screen back="Notifications">
      {notifications.length ? (
        notifications.map((n) => (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            onPress={() => router.navigate(TARGETS[n.kind])}
            style={({ pressed }) => [
              styles.item,
              !n.read && styles.unread,
              pressed && { opacity: 0.7 },
            ]}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Txt v="strong" style={{ flex: 1 }}>
                {n.title}
              </Txt>
              {n.read ? null : <Pill label="New" tone="primary" />}
            </View>
            <Txt v="muted">{n.body}</Txt>
            <Txt v="caption">{n.time}</Txt>
          </Pressable>
        ))
      ) : (
        <EmptyState
          icon={Bell}
          title="No notifications"
          body="Updates about your visits and records will appear here."
        />
      )}
      {unread ? (
        <Button
          title="Mark all as read"
          variant="outline"
          onPress={() => store.markNotificationsRead()}
        />
      ) : null}
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  item: {
    gap: 4,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  unread: { borderColor: colors.leafBorder, backgroundColor: colors.leafSoft },
}));
