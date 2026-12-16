import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { CalendarCheck, HeartPulse, Search, Stethoscope } from "@/components/icons";
import { FacilityRow } from "@/components/facility";
import { Screen } from "@/components/layout";
import {
  Button,
  Card,
  EmptyState,
  Field,
  IconTile,
  LinkText,
  PageHeader,
  Notice,
  StatusPill,
  Txt,
} from "@/components/ui";
import { getFacility } from "@/data/facilities";
import { formatDayMonth } from "@/lib/format";
import { computeBmi, latestMeasurements, splitAppointments, syncText, useStore } from "@/lib/store";
import { createStyles, fonts, radius, useColors } from "@/theme";

export default function Dashboard() {
  const colors = useColors();
  const styles = useStyles();
  const state = useStore();
  const { session, appointments, measurements, savedFacilities, registration } = state;
  const [concern, setConcern] = useState("");

  const firstName = session?.displayName.split(" ")[0] || "there";
  const next = splitAppointments(appointments).upcoming[0];
  const latest = latestMeasurements(measurements);
  const bmi = computeBmi(measurements);
  const saved = savedFacilities.map(getFacility).filter((f) => f != null);

  const search = () => {
    const q = concern.trim();
    router.navigate(q ? { pathname: "/find-care", params: { q, at: Date.now() } } : "/find-care");
  };

  const vitals = [
    {
      label: "Blood pressure",
      value:
        latest.blood_pressure && `${latest.blood_pressure.value}/${latest.blood_pressure.value2}`,
      unit: "mmHg",
    },
    { label: "Heart rate", value: latest.heart_rate?.value, unit: "bpm" },
    { label: "Weight", value: latest.weight?.value, unit: "kg" },
    { label: "BMI", value: bmi?.value, unit: bmi ? `at ${bmi.heightCm} cm` : "" },
  ];

  return (
    <Screen>
      <PageHeader title={`Hello, ${firstName}`} subtitle={syncText(state)} />
      {session?.mode === "account" && registration === "PENDING" ? (
        <Notice>
          TakeHealth is reviewing your registration. You can use the app now; visits are confirmed
          after you're approved.
        </Notice>
      ) : null}
      {session?.mode === "account" && state.unreadMessages ? (
        <Notice action={<LinkText title="Read" onPress={() => router.push("/messages")} />}>
          {state.unreadMessages === 1
            ? "You have a new message from TakeHealth."
            : `You have ${state.unreadMessages} new messages from TakeHealth.`}
        </Notice>
      ) : null}
      {registration === "REJECTED" ? (
        <Notice tone="error">
          Your registration wasn't approved, so new information isn't being sent. Contact TakeHealth
          for help.
        </Notice>
      ) : null}

      <Card style={{ gap: 12, backgroundColor: colors.secondary }}>
        <Txt v="heading">What do you need help with?</Txt>
        <Txt v="muted">
          Tell us what you need. We'll help you find facilities equipped to provide the right care.
        </Txt>
        <Field
          label="Health concern or service"
          value={concern}
          onChangeText={setConcern}
          placeholder="e.g. chest pain, ECG, antenatal"
          returnKeyType="search"
          onSubmitEditing={search}
        />
        <Button title="Find the right care" icon={Search} onPress={search} />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            size="sm"
            variant="outline"
            title="Symptoms"
            accessibilityLabel="Assess symptoms"
            icon={Stethoscope}
            style={{ flex: 1 }}
            onPress={() => router.navigate("/assessment")}
          />
          <Button
            size="sm"
            variant="outline"
            title="My health"
            icon={HeartPulse}
            style={{ flex: 1 }}
            onPress={() => router.navigate("/my-health")}
          />
        </View>
      </Card>

      <Card
        title="Upcoming care"
        action={<LinkText title="All visits" onPress={() => router.push("/appointments")} />}
      >
        {next ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/appointments")}
            style={{ flexDirection: "row", gap: 12 }}
          >
            <IconTile icon={CalendarCheck} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt v="strong">{next.reason}</Txt>
              <Txt v="caption">
                {next.facilityName} · {formatDayMonth(next.preferredDate)} · {next.preferredTime}
              </Txt>
              <StatusPill status={next.status} />
            </View>
          </Pressable>
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title="No upcoming visits"
            body="Appointment requests appear here with their current status."
          />
        )}
      </Card>

      <Card
        title="Latest readings"
        action={<LinkText title="View all" onPress={() => router.navigate("/my-health")} />}
      >
        <View style={styles.grid}>
          {vitals.map((vital) => (
            <View key={vital.label} style={styles.vital}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>
                {vital.label}
              </Txt>
              <Txt v="heading" style={{ fontSize: 20, lineHeight: 28 }}>
                {vital.value ?? "—"}
                {vital.value != null ? <Txt v="caption"> {vital.unit}</Txt> : null}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      <Card title="Saved facilities">
        {saved.length ? (
          <View style={{ gap: 8 }}>
            {saved.map((f) => (
              <FacilityRow key={f.id} facility={f} />
            ))}
          </View>
        ) : (
          <Txt v="muted">Save a facility in Find care to keep it here.</Txt>
        )}
      </Card>

      <Txt v="caption" style={{ textAlign: "center" }}>
        Test version · the facilities and prices listed are samples
      </Txt>
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  vital: {
    flexGrow: 1,
    flexBasis: "45%",
    padding: 12,
    gap: 2,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
}));
