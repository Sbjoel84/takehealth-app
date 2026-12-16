import { useCallback, useState } from "react";
import { Alert, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { CalendarCheck, FileText } from "@/components/icons";
import { RescheduleSheet } from "@/components/booking";
import { FacilityImage, openFacility, openProduct } from "@/components/facility";
import { Screen } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, EmptyState, PageHeader, StatusPill, Txt } from "@/components/ui";
import { getFacility } from "@/data/facilities";
import { getProductByPlace } from "@/data/products";
import type { Appointment } from "@/data/types";
import { formatDayMonth } from "@/lib/format";
import { isSample, splitAppointments, store, syncNow, useStore } from "@/lib/store";

export default function Appointments() {
  const state = useStore();
  const { appointments } = state;

  // Show the team's latest decisions whenever this screen opens.
  useFocusEffect(
    useCallback(() => {
      void syncNow();
    }, []),
  );
  const { upcoming, past } = splitAppointments(appointments);
  const [moving, setMoving] = useState<Appointment | null>(null);

  return (
    <Screen back="Appointments">
      <PageHeader
        title="Your visits"
        subtitle={
          isSample(state)
            ? "A visit is only final once the facility confirms it."
            : "A visit is only final once TakeHealth confirms it."
        }
      />
      {isSample(state) ? null : (
        <Button
          title="Bookings with verified facilities"
          variant="secondary"
          onPress={() => router.push("/care")}
        />
      )}
      {appointments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No appointments yet"
          body="Find a facility that fits your needs, then request a visit."
          action={
            <Button
              title="Find care"
              variant="secondary"
              onPress={() => router.navigate("/find-care")}
            />
          }
        />
      ) : null}
      {upcoming.length ? <Txt v="section">Upcoming</Txt> : null}
      {upcoming.map((a) => (
        <AppointmentCard key={a.id} appointment={a} onMove={() => setMoving(a)} />
      ))}
      {past.length ? <Txt v="section">Past</Txt> : null}
      {past.map((a) => (
        <AppointmentCard key={a.id} appointment={a} />
      ))}
      {moving ? <RescheduleSheet appointment={moving} onClose={() => setMoving(null)} /> : null}
    </Screen>
  );
}

/** Without `onMove` the card is read-only history. */
function AppointmentCard({
  appointment: a,
  onMove,
}: {
  appointment: Appointment;
  onMove?: () => void;
}) {
  const product = getProductByPlace(a.facilityId);
  const confirmCancel = () =>
    Alert.alert("Cancel this appointment?", `${a.reason} at ${a.facilityName}`, [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel appointment",
        style: "destructive",
        onPress: () => {
          store.cancelAppointment(a.id);
          toast("Appointment cancelled");
        },
      },
    ]);

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <FacilityImage facility={product ?? getFacility(a.facilityId)} size={60} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="strong">{a.reason}</Txt>
          <Txt v="caption">{a.providerName ?? a.facilityName}</Txt>
          <Txt v="caption">
            {formatDayMonth(a.preferredDate)} · {a.preferredTime}
          </Txt>
          {a.message ? <Txt v="caption">TakeHealth: {a.message}</Txt> : null}
          {a.note ? <Txt v="caption">Note: {a.note}</Txt> : null}
          <View style={{ marginTop: 4 }}>
            <StatusPill status={a.status} />
          </View>
        </View>
      </View>
      {a.byTeam ? (
        onMove ? (
          <View style={{ gap: 8 }}>
            <Txt v="caption">TakeHealth arranged this visit. To change it, send us a message.</Txt>
            <Button
              size="sm"
              variant="outline"
              title="Message TakeHealth"
              onPress={() => router.push("/messages")}
            />
          </View>
        ) : null
      ) : onMove ? (
        <View style={{ gap: 8 }}>
          {product ? null : (
            <Button
              size="sm"
              variant="secondary"
              title="Prepare visit summary"
              icon={FileText}
              onPress={() =>
                router.push({ pathname: "/summary", params: { facilityId: a.facilityId } })
              }
            />
          )}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button
              size="sm"
              variant="outline"
              title="Reschedule"
              style={{ flex: 1 }}
              onPress={onMove}
            />
            <Button
              size="sm"
              variant="destructiveGhost"
              title="Cancel"
              accessibilityLabel={`Cancel ${a.reason}`}
              style={{ flex: 1 }}
              onPress={confirmCancel}
            />
          </View>
        </View>
      ) : (
        <Button
          size="sm"
          variant="outline"
          title={product ? "View service" : "View facility"}
          onPress={() => (product ? openProduct(product.id) : openFacility(a.facilityId))}
        />
      )}
    </Card>
  );
}
