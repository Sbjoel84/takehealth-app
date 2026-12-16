import { useState } from "react";
import { Alert, Pressable, Switch, View } from "react-native";
import { router } from "expo-router";
import { LogOut, Pencil, Plus, Trash2, X } from "@/components/icons";
import { Row, Screen, Sheet } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, ChipSelect, Field, LinkText, PageHeader, Pill, Txt } from "@/components/ui";
import type { ConsentRecord } from "@/data/types";
import { ApiError } from "@/lib/api";
import { formatDate, initials } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/matching";
import { CONSULTATION_LABELS, GENDER_LABELS } from "@/lib/profile-options";
import { isSample, profileCompletion, store, useStore, type MedicalProfile } from "@/lib/store";
import { createStyles, fonts, radius, useColors } from "@/theme";

const MEDICAL_SECTIONS: { key: keyof MedicalProfile; title: string; placeholder: string }[] = [
  { key: "allergies", title: "Allergies", placeholder: "e.g. Penicillin" },
  { key: "medications", title: "Current medicines", placeholder: "e.g. Amlodipine 5mg" },
  { key: "conditions", title: "Conditions", placeholder: "e.g. Asthma" },
  { key: "history", title: "Medical history", placeholder: "e.g. Typhoid treatment" },
  { key: "procedures", title: "Past procedures", placeholder: "e.g. Appendectomy" },
  { key: "familyHistory", title: "Family history", placeholder: "e.g. Diabetes (mother)" },
];

const CONSENTS: { key: Exclude<keyof ConsentRecord, "updatedAt">; title: string; body: string }[] =
  [
    {
      key: "shareSummaryWithFacility",
      title: "Share visit summaries",
      body: "Lets you share a summary with a facility. You still approve each one.",
    },
    {
      key: "shareMeasurementsWithFacility",
      title: "Include readings by default",
      body: "Adds your latest readings to new summaries.",
    },
    {
      key: "allowServiceMessages",
      title: "Service messages",
      body: "Appointment and account updates.",
    },
    {
      key: "allowResearchUse",
      title: "Research use",
      body: "Use of de-identified data for health research.",
    },
  ];

export default function Profile() {
  const styles = useStyles();
  const colors = useColors();
  const state = useStore();
  const { profile, medical, consents } = state;
  const [adding, setAdding] = useState<(typeof MEDICAL_SECTIONS)[number] | null>(null);
  const completion = profileCompletion(profile, medical);
  const prefs = profile.preferences;
  const sample = isSample(state);
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    setLeaving(true);
    await store.signOut();
  };

  const requestDeletion = async () => {
    try {
      await store.requestDeletion();
      toast("TakeHealth has your deletion request");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Couldn't send your request");
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      sample ? "Reset the sample data?" : "Delete your account and data?",
      sample
        ? "Your changes to the sample data are erased and you're signed out."
        : "We'll ask TakeHealth to delete your account. Your data is erased from this phone now, and you're signed out.",
      [
        { text: "Keep my data", style: "cancel" },
        {
          text: sample ? "Reset" : "Request deletion",
          style: "destructive",
          onPress: () => {
            if (!sample) return void requestDeletion();
            store.resetSample();
            toast("Sample data reset");
          },
        },
      ],
    );

  const confirmRemove = (section: keyof MedicalProfile, id: string, label: string) =>
    Alert.alert(`Remove ${label}?`, "It will be taken out of your medical profile.", [
      { text: "Keep it", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => store.removeMedicalItem(section, id) },
    ]);

  return (
    <Screen>
      <PageHeader
        title="Profile"
        subtitle={
          sample
            ? "You're looking around as a guest. This person and their health data are made up."
            : undefined
        }
      />

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View style={styles.avatar} accessible={false}>
            <Txt allowFontScaling={false} style={styles.avatarText}>
              {initials(profile.fullName)}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="heading">{profile.fullName}</Txt>
            <Txt v="caption">{profile.email}</Txt>
            {profile.phone ? <Txt v="caption">{profile.phone}</Txt> : null}
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Txt v="caption">Profile {completion}% complete</Txt>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Profile completion"
            accessibilityValue={{ min: 0, max: 100, now: completion }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${completion}%` }]} />
          </View>
        </View>
        <Button
          size="sm"
          variant="secondary"
          title="Edit profile"
          icon={Pencil}
          onPress={() => router.push("/edit-profile")}
        />
      </Card>

      <Card title="Personal information">
        <Row
          label="Date of birth"
          value={profile.dateOfBirth ? formatDate(profile.dateOfBirth) : ""}
        />
        <Row label="Gender" value={profile.gender ? GENDER_LABELS[profile.gender] : ""} />
        <Row label="Area" value={profile.area} />
        <Row label="Language" value={profile.preferredLanguage} />
        <Row label="Emergency contact" value={profile.emergencyContactName} />
        <Row label="Contact's phone" value={profile.emergencyContactPhone} />
      </Card>

      <Card title="Care preferences">
        <Row
          label="Facility type"
          value={
            FACILITY_TYPE_LABELS[prefs.facilityType as keyof typeof FACILITY_TYPE_LABELS] ??
            "No preference"
          }
        />
        <Row label="Consultation" value={CONSULTATION_LABELS[prefs.consultationMethod]} />
        <Row label="Accessibility" value={prefs.accessibilityNeeds} />
        <Row label="Best times" value={prefs.appointmentTimes} />
        <Row label="Budget" value={prefs.budget} />
        <Row label="Insurance" value={prefs.insurance} />
      </Card>

      <Card title="Medical profile" style={{ gap: 18 }}>
        {MEDICAL_SECTIONS.map((section) => (
          <View key={section.key} style={{ gap: 8 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Txt v="label">{section.title}</Txt>
              <Button
                size="sm"
                variant="ghost"
                title="Add"
                icon={Plus}
                accessibilityLabel={`Add to ${section.title}`}
                onPress={() => setAdding(section)}
              />
            </View>
            {medical[section.key].length ? (
              medical[section.key].map((item) => (
                <View key={item.id} style={styles.item}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt>{item.label}</Txt>
                    {item.detail ? <Txt v="caption">{item.detail}</Txt> : null}
                    {item.status === "unknown" ? (
                      <Pill label="Unknown, to confirm" tone="amber" />
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.label}`}
                    hitSlop={12}
                    onPress={() => confirmRemove(section.key, item.id, item.label)}
                  >
                    <X size={18} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              ))
            ) : (
              <Txt v="caption">Nothing added</Txt>
            )}
          </View>
        ))}
      </Card>

      <Card title="Privacy and consent" style={{ gap: 14 }}>
        {CONSENTS.map(({ key, title, body }) => (
          <View key={key} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt v="label">{title}</Txt>
              <Txt v="caption">{body}</Txt>
            </View>
            <Switch
              accessibilityLabel={title}
              value={consents[key]}
              onValueChange={(value) => store.updateConsents({ [key]: value })}
              trackColor={{ true: colors.primary, false: colors.inputBorder }}
              thumbColor="#ffffff"
            />
          </View>
        ))}
        <Txt v="caption">
          {consents.updatedAt ? `Last changed ${formatDate(consents.updatedAt)}. ` : ""}
          {sample
            ? "Sample data never leaves this phone."
            : "TakeHealth's own team can always see what you record here, to review it and arrange care."}
        </Txt>
      </Card>

      <Card title="Your health information" style={{ gap: 14 }}>
        <LinkText title="Readings and records" onPress={() => router.navigate("/my-health")} />
        <LinkText title="Visit summary" onPress={() => router.push("/summary")} />
        <LinkText title="Appointments" onPress={() => router.push("/appointments")} />
      </Card>

      {sample ? null : (
        <Card title="You and TakeHealth" style={{ gap: 14 }}>
          <LinkText
            title={state.unreadMessages ? `Messages (${state.unreadMessages} new)` : "Messages"}
            onPress={() => router.push("/messages")}
          />
          <LinkText title="Documents" onPress={() => router.push("/documents")} />
          <LinkText title="Plan orders" onPress={() => router.push("/orders")} />
        </Card>
      )}

      <Card title="Verified facilities" style={{ gap: 14 }}>
        <LinkText title="Find a facility" onPress={() => router.push("/directory")} />
        {sample ? null : (
          <>
            <LinkText title="Facility bookings" onPress={() => router.push("/care")} />
            <LinkText title="Payments" onPress={() => router.push("/care?tab=payments")} />
            <LinkText title="My plan" onPress={() => router.push("/care?tab=plan")} />
            <LinkText title="Insurance" onPress={() => router.push("/care?tab=insurance")} />
          </>
        )}
      </Card>

      <View style={{ gap: 10 }}>
        <Button
          title="Sign out"
          variant="outline"
          icon={LogOut}
          loading={leaving}
          onPress={() => void signOut()}
        />
        <Button
          title={sample ? "Reset sample data" : "Delete my account"}
          variant="destructiveGhost"
          icon={Trash2}
          onPress={confirmDelete}
        />
      </View>

      {adding ? <AddMedicalItem section={adding} onClose={() => setAdding(null)} /> : null}
    </Screen>
  );
}

function AddMedicalItem({
  section,
  onClose,
}: {
  section: (typeof MEDICAL_SECTIONS)[number];
  onClose: () => void;
}) {
  const [label, setLabel] = useState("");
  const [detail, setDetail] = useState("");
  const [status, setStatus] = useState<"known" | "unknown">("known");
  const [submitted, setSubmitted] = useState(false);

  return (
    <Sheet open title={section.title} onClose={onClose}>
      <Field
        label="Name"
        value={label}
        onChangeText={setLabel}
        placeholder={section.placeholder}
        error={submitted && !label.trim() ? "Enter a name" : null}
      />
      <Field
        label="Details (optional)"
        value={detail}
        onChangeText={setDetail}
        placeholder="e.g. dose, reaction or year"
      />
      <View style={{ gap: 8 }}>
        <Txt v="label">How sure are you?</Txt>
        <ChipSelect
          options={[
            { value: "known", label: "I know this" },
            { value: "unknown", label: "Not sure, to confirm" },
          ]}
          value={status}
          onChange={setStatus}
        />
      </View>
      <Button
        title="Add"
        onPress={() => {
          setSubmitted(true);
          if (!label.trim()) return;
          store.addMedicalItem(section.key, {
            label: label.trim(),
            status,
            detail: detail.trim() || undefined,
          });
          onClose();
        }}
      />
    </Sheet>
  );
}

const useStyles = createStyles((colors) => ({
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  avatarText: { fontFamily: fonts.display, fontSize: 21, lineHeight: 28, color: colors.onPrimary },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.muted, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
}));
