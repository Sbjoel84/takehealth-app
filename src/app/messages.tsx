import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, AppState, View, type ScrollView } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { Mail } from "@/components/icons";
import { Screen } from "@/components/layout";
import { Button, EmptyState, Field, Notice, Txt } from "@/components/ui";
import { market, useAction, useLoad, whenText } from "@/lib/market";
import { isSample, store, useStore } from "@/lib/store";
import { createStyles, radius, useColors } from "@/theme";

interface Message {
  id: string;
  fromStaff: boolean;
  content: string;
  createdAt: string;
}

const CHECK_EVERY_MS = 15_000;

/** The same conversation with the team as in the website's client portal. */
export default function Messages() {
  const styles = useStyles();
  const colors = useColors();
  const sample = isSample(useStore());
  const { data, problem, reload } = useLoad<{ data: Message[] }>(
    sample ? null : "/api/me/messages",
  );
  const { busy, run } = useAction();
  const [text, setText] = useState("");
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const messages = data?.data;
  const last = messages?.at(-1)?.id;

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => {
        if (AppState.currentState === "active") void reload();
      }, CHECK_EVERY_MS);
      return () => clearInterval(timer);
    }, [reload]),
  );
  useEffect(() => {
    // Loading the conversation marks it as read on the server.
    if (messages) store.messagesRead();
  }, [messages]);
  useEffect(() => {
    if (!last) return;
    // After the new message has been laid out.
    const timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 80);
    return () => clearTimeout(timer);
  }, [last]);

  if (sample) return <Redirect href="/dashboard" />;

  const send = () => {
    const content = text.trim();
    if (!content) return;
    void run(async () => {
      await market.post("/api/me/messages", { content });
      setText("");
      await reload();
    });
  };

  return (
    <Screen
      back="Messages"
      scrollRef={scroll}
      footer={
        <View style={{ gap: 10 }}>
          <Field
            label="Message to TakeHealth"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={4000}
            style={{ minHeight: 56, maxHeight: 120 }}
          />
          <Button title="Send" loading={busy} disabled={!text.trim()} onPress={send} />
        </View>
      }
    >
      <Notice tone="warning">
        Messages aren't watched around the clock. In an emergency, call 112.
      </Notice>
      {problem ? (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" title="Try again" onPress={() => void reload()} />
          }
        >
          {problem}
        </Notice>
      ) : null}
      {messages?.map((m) => (
        <View key={m.id} style={[styles.bubble, m.fromStaff ? styles.theirs : styles.mine]}>
          <Txt v="caption">{m.fromStaff ? "TakeHealth" : "You"}</Txt>
          <Txt selectable>{m.content}</Txt>
          <Txt v="caption">{whenText(m.createdAt)}</Txt>
        </View>
      ))}
      {messages?.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No messages yet"
          body="Ask TakeHealth's team a question. Their reply will appear here."
        />
      ) : null}
      {!messages && !problem ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
      ) : null}
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  bubble: {
    maxWidth: "85%",
    gap: 4,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mine: { alignSelf: "flex-end", backgroundColor: colors.leafSoft },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.card },
}));
