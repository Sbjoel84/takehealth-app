import { useState } from "react";
import { Share, Switch, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { FileText, Share2 } from "@/components/icons";
import { Screen } from "@/components/layout";
import { toast } from "@/components/toast";
import {
  Button,
  Card,
  ChipSelect,
  EmptyState,
  Field,
  LinkText,
  Notice,
  PageHeader,
  Txt,
} from "@/components/ui";
import { getFacility } from "@/data/facilities";
import { formatDate, formatTime } from "@/lib/format";
import { isSample, splitAppointments, store, useStore } from "@/lib/store";
import { buildSummary, summaryToText } from "@/lib/summary";
import { useColors } from "@/theme";

export default function Summary() {
  const colors = useColors();
  const params = useLocalSearchParams<{ facilityId?: string }>();
  const state = useStore();
  const { appointments, savedFacilities, consents, profile, shares } = state;
  const sample = isSample(state);

  // Facilities the user already has a relationship with, plus the one they came from.
  const recipients = [
    ...new Set([
      ...(params.facilityId ? [params.facilityId] : []),
      ...splitAppointments(appointments).upcoming.map((a) => a.facilityId),
      ...savedFacilities,
    ]),
  ]
    .map(getFacility)
    .filter((f) => f != null);

  const [recipientId, setRecipientId] = useState(params.facilityId ?? "");
  const [excluded, setExcluded] = useState<string[]>(() =>
    consents.shareMeasurementsWithFacility ? [] : ["readings"],
  );
  const [notes, setNotes] = useState("");
  const [agreed, setAgreed] = useState(false);

  const sections = buildSummary(state);
  const included = sections.filter((s) => !excluded.includes(s.id));
  const recipient = recipients.find((f) => f.id === recipientId);
  const hasContent = included.length > 0 || notes.trim().length > 0;

  // Consent covers exactly what was on screen, so any change asks for it again.
  const changed =
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A) => {
      setAgreed(false);
      fn(...args);
    };

  const lastShare = recipient && shares.find((s) => s.facilityId === recipient.id);

  const share = () => {
    if (!recipient) return;
    store.recordShare(recipient, included, notes);
    setAgreed(false);
    toast(
      sample ? "Sample mode: nothing was sent" : "Summary shared with TakeHealth for your visit",
    );
  };

  const exportText = async () => {
    if (!recipient) return;
    try {
      await Share.share({
        message: summaryToText(profile.fullName, recipient.name, included, notes),
      });
    } catch {
      toast("Couldn't open sharing on this device");
    }
  };

  return (
    <Screen back="Visit summary">
      <PageHeader
        title="Prepare for your visit"
        subtitle="Choose what to include. It isn't shared until you agree."
      />

      <Card title="Who is it for?">
        {recipients.length ? (
          <ChipSelect
            options={recipients.map((f) => ({ value: f.id, label: f.name }))}
            value={recipientId}
            onChange={changed(setRecipientId)}
          />
        ) : (
          <EmptyState
            icon={FileText}
            title="Choose a facility first"
            body="Save a facility or request a visit, and it will appear here."
            action={
              <Button
                title="Find care"
                variant="secondary"
                onPress={() => router.navigate("/find-care")}
              />
            }
          />
        )}
      </Card>

      {sections.length ? (
        sections.map((s) => {
          const on = !excluded.includes(s.id);
          return (
            <Card
              key={s.id}
              title={s.title}
              action={
                <Switch
                  accessibilityLabel={`Include ${s.title}`}
                  value={on}
                  onValueChange={changed((value: boolean) =>
                    setExcluded(value ? excluded.filter((id) => id !== s.id) : [...excluded, s.id]),
                  )}
                  trackColor={{ true: colors.primary, false: colors.inputBorder }}
                  thumbColor="#ffffff"
                />
              }
            >
              {on ? (
                <View style={{ gap: 6 }}>
                  {s.lines.map((line) => (
                    <Txt key={line} style={{ fontSize: 14 }}>
                      {line}
                    </Txt>
                  ))}
                </View>
              ) : (
                <Txt v="caption">Not included</Txt>
              )}
            </Card>
          );
        })
      ) : (
        <Notice>
          There's nothing to summarise yet. Complete an assessment, add readings or fill in your
          medical profile first.
        </Notice>
      )}

      <Field
        label="Your notes (optional)"
        value={notes}
        onChangeText={changed(setNotes)}
        multiline
        placeholder="Questions to ask, or anything else they should know"
      />

      {!consents.shareSummaryWithFacility ? (
        <Notice
          tone="warning"
          action={
            <LinkText
              title="Turn on sharing"
              onPress={() => store.updateConsents({ shareSummaryWithFacility: true })}
            />
          }
        >
          Sharing summaries is turned off in your privacy settings.
        </Notice>
      ) : recipient && hasContent ? (
        <Card title="Your consent" style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Txt style={{ flex: 1 }}>
              I agree to share the details shown above with{" "}
              {sample
                ? recipient.name
                : `TakeHealth's care team, for my visit to ${recipient.name}`}
              .
            </Txt>
            <Switch
              accessibilityLabel={`Agree to share with ${recipient.name}`}
              value={agreed}
              onValueChange={setAgreed}
              trackColor={{ true: colors.primary, false: colors.inputBorder }}
              thumbColor="#ffffff"
            />
          </View>
          <Button
            title={sample ? "Share with facility (demo)" : "Share with TakeHealth"}
            disabled={!agreed}
            onPress={share}
          />
          <Button
            title="Send as text from my phone"
            icon={Share2}
            variant="outline"
            disabled={!agreed}
            onPress={() => void exportText()}
          />
          <Txt v="caption">
            {sample ? "The demo option sends nothing. " : ""}Sending as text opens your phone's
            share menu, and the app you pick there will receive these details.
          </Txt>
          {lastShare ? (
            <Txt v="caption">
              Last shared: {formatDate(lastShare.sharedAt)} at {formatTime(lastShare.sharedAt)}
            </Txt>
          ) : null}
        </Card>
      ) : (
        <Notice>
          {recipient
            ? "Include at least one section to continue."
            : "Choose a facility to continue."}
        </Notice>
      )}
    </Screen>
  );
}
