import { useState } from "react";
import { View } from "react-native";
import { DayPicker } from "@/components/booking";
import { Button, ChipSelect, Notice, Txt } from "@/components/ui";
import { upcomingDays } from "@/lib/format";
import { clockText, query, useLoad } from "@/lib/market";

/** A day, and the facility's free times on it. Remount it (with a key) to check again. */
export function SlotPicker({
  facilityId,
  serviceId,
  slot,
  onSlot,
}: {
  facilityId: string;
  serviceId: string;
  slot: string;
  onSlot: (slot: string) => void;
}) {
  const [date, setDate] = useState(() => upcomingDays(2)[1]!.key);
  const slots = useLoad<{ data: string[] }>(
    `/api/directory/facilities/${facilityId}/slots${query({ date, serviceId })}`,
  );
  return (
    <>
      <DayPicker
        label="Day"
        date={date}
        onDate={(d) => {
          setDate(d);
          onSlot("");
        }}
      />
      <View style={{ gap: 8 }}>
        <Txt v="label">Free times, in Nigerian time</Txt>
        {slots.problem ? (
          <Notice
            tone="error"
            action={
              <Button
                size="sm"
                variant="outline"
                title="Try again"
                onPress={() => void slots.reload()}
              />
            }
          >
            {slots.problem}
          </Notice>
        ) : slots.loading ? (
          <Txt v="muted">Checking…</Txt>
        ) : slots.data?.data.length ? (
          <ChipSelect
            options={slots.data.data.map((s) => ({ value: s, label: clockText(s) }))}
            value={slot}
            onChange={onSlot}
          />
        ) : (
          <Txt v="muted">No free times that day. Try another one.</Txt>
        )}
      </View>
    </>
  );
}
