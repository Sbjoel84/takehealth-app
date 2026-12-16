import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Sheet } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, ChipSelect, Field, Notice, Txt } from "@/components/ui";
import type { Appointment, Facility } from "@/data/types";
import { upcomingDays } from "@/lib/format";
import { isSample, store, useStore } from "@/lib/store";
import { createStyles, fonts, radius, useColors } from "@/theme";

const DAYS_AHEAD = 30;
const SLOTS = ["9:00 AM", "10:30 AM", "12:00 PM", "2:00 PM", "3:30 PM", "5:00 PM"];

export function DayPicker({
  label,
  date,
  onDate,
}: {
  label: string;
  date: string;
  onDate: (d: string) => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={{ gap: 8 }}>
      <Txt v="label">{label}</Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityRole="radiogroup"
        contentContainerStyle={{ gap: 8 }}
      >
        {upcomingDays(DAYS_AHEAD).map((d) => {
          const active = d.key === date;
          const color = active ? { color: colors.onPrimary } : null;
          return (
            <Pressable
              key={d.key}
              accessibilityRole="radio"
              accessibilityLabel={`${d.weekday} ${d.day} ${d.month}`}
              accessibilityState={{ checked: active }}
              onPress={() => onDate(d.key)}
              style={[
                styles.day,
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
            >
              <Txt v="caption" style={color}>
                {d.weekday}
              </Txt>
              <Txt style={[{ fontFamily: fonts.display, fontSize: 18 }, color]}>{d.day}</Txt>
              <Txt v="caption" style={color}>
                {d.month}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function DayAndTime({
  date,
  time,
  onDate,
  onTime,
}: {
  date: string;
  time: string;
  onDate: (d: string) => void;
  onTime: (t: string) => void;
}) {
  // Keep an existing time that isn't one of the standard slots.
  const slots = SLOTS.includes(time) ? SLOTS : [time, ...SLOTS];
  return (
    <>
      <DayPicker label="Preferred day" date={date} onDate={onDate} />
      <View style={{ gap: 8 }}>
        <Txt v="label">Preferred time</Txt>
        <ChipSelect
          options={slots.map((s) => ({ value: s, label: s }))}
          value={time}
          onChange={onTime}
        />
      </View>
    </>
  );
}

/**
 * Asks for a visit to a facility or, with `service`, for one of TakeHealth's own services.
 * Mount only while open, so the form starts fresh each time.
 */
export function BookingSheet({
  facility,
  service,
  onClose,
}: {
  facility: Pick<Facility, "id" | "name"> & Partial<Pick<Facility, "referralRequired">>;
  service?: { name: string; price: string };
  onClose: () => void;
}) {
  const state = useStore();
  const { assessment } = state;
  const sample = isSample(state);
  const [reason, setReason] = useState(
    service ? `${service.name} (${service.price})` : (assessment?.need.concern ?? ""),
  );
  const [date, setDate] = useState("");
  const [time, setTime] = useState(SLOTS[0]!);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    setSubmitted(true);
    if (!reason.trim() || !date) return;
    const created = store.requestAppointment({
      facilityId: facility.id,
      facilityName: facility.name,
      reason: reason.trim(),
      preferredDate: date,
      preferredTime: time,
      note: note.trim() || undefined,
    });
    onClose();
    router.push("/appointments");
    toast(
      !created
        ? "You already have this request"
        : sample
          ? "Request saved. It isn't confirmed yet."
          : "Request sent for review. It isn't confirmed yet.",
    );
  };

  return (
    <Sheet open title={service ? "Request this service" : "Request appointment"} onClose={onClose}>
      <Notice>
        {sample
          ? `Sample mode: this request stays on your phone and is not sent to ${facility.name}.`
          : service
            ? "TakeHealth's team will contact you to confirm the time, the final price and how to pay. Nothing is charged in the app."
            : "TakeHealth's team will review this and confirm who you'll see and when. The facilities listed are samples for now, so your visit may be with a different provider."}
      </Notice>
      {facility.referralRequired ? (
        <Notice tone="warning">This facility asks for a referral letter.</Notice>
      ) : null}
      {service ? (
        <View style={{ gap: 2 }}>
          <Txt v="strong">{service.name}</Txt>
          <Txt v="muted">{facility.name}</Txt>
          <Txt v="strong">{service.price}</Txt>
        </View>
      ) : (
        <Field
          label="Reason for visit"
          value={reason}
          onChangeText={setReason}
          placeholder="e.g. blood pressure review"
          error={submitted && !reason.trim() ? "Add a reason for your visit" : null}
        />
      )}
      <DayAndTime date={date} time={time} onDate={setDate} onTime={setTime} />
      {submitted && !date ? <Notice tone="error">Choose a preferred day.</Notice> : null}
      <Field
        label={service ? "Note (optional)" : "Note for the facility (optional)"}
        value={note}
        onChangeText={setNote}
        placeholder={
          service
            ? "e.g. your goals, or a better time to call"
            : "e.g. bringing previous lab results"
        }
      />
      <Button title={sample ? "Save request" : "Send request"} onPress={submit} />
    </Sheet>
  );
}

export function RescheduleSheet({
  appointment,
  onClose,
}: {
  appointment: Appointment;
  onClose: () => void;
}) {
  const [date, setDate] = useState(appointment.preferredDate);
  const [time, setTime] = useState(appointment.preferredTime);
  const unchanged = date === appointment.preferredDate && time === appointment.preferredTime;

  return (
    <Sheet open title="Choose a new time" onClose={onClose}>
      <Txt v="muted">
        {appointment.reason} at {appointment.facilityName}
      </Txt>
      <DayAndTime date={date} time={time} onDate={setDate} onTime={setTime} />
      <Button
        title="Request new time"
        disabled={unchanged}
        onPress={() => {
          store.rescheduleAppointment(appointment.id, date, time);
          onClose();
          toast("New time requested. It isn't confirmed yet.");
        }}
      />
    </Sheet>
  );
}

const useStyles = createStyles((colors) => ({
  day: {
    width: 66,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.card,
  },
}));
