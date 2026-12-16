import { useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { CalendarCheck, Mail, Navigation, Phone } from "@/components/icons";
import { SlotPicker } from "@/components/slots";
import { Row, Screen, Sheet } from "@/components/layout";
import { toast } from "@/components/toast";
import {
  Button,
  Card,
  ChipSelect,
  Field,
  LinkText,
  Notice,
  PageHeader,
  Pill,
  Txt,
  Wrap,
} from "@/components/ui";
import {
  market,
  naira,
  openCheckout,
  problemText,
  useAction,
  useLoad,
  type Booking,
  type LiveProfile,
  type Payment,
} from "@/lib/market";
import { store, useStore } from "@/lib/store";
import { useColors } from "@/theme";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const openLink = (url: string) =>
  void Linking.openURL(url).catch(() => toast("Couldn't open that on this device"));

export default function LiveFacilityScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    data: f,
    problem,
    reload,
  } = useLoad<LiveProfile>(`/api/directory/facilities/${encodeURIComponent(id)}`);
  const { session } = useStore();
  const [booking, setBooking] = useState(false);

  if (!f) {
    return (
      <Screen back="Facility">
        {problem ? (
          <Notice
            tone="error"
            action={
              <Button size="sm" variant="outline" title="Try again" onPress={() => void reload()} />
            }
          >
            {problem}
          </Notice>
        ) : (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
        )}
      </Screen>
    );
  }

  const bookable = f.payment.direct || f.payment.platform;
  const start = () => {
    if (session?.mode === "account") return setBooking(true);
    toast("Sign in to book a visit");
    // A guest has to leave the sample account before signing in.
    if (session) void store.signOut();
    else router.push("/sign-in");
  };

  return (
    <Screen
      back="Facility"
      footer={
        bookable ? <Button title="Book a visit" icon={CalendarCheck} onPress={start} /> : undefined
      }
    >
      <View style={{ gap: 8 }}>
        <Wrap>
          <Pill label="Verified by TakeHealth" tone="primary" />
          <Pill label={f.openNow ? "Open now" : "Closed now"} tone={f.openNow ? "soft" : "muted"} />
        </Wrap>
        <PageHeader
          real
          title={f.name}
          subtitle={[f.type, f.category?.name].filter(Boolean).join(", ")}
        />
        {f.description ? <Txt>{f.description}</Txt> : null}
      </View>

      <Card title="Services and prices" style={{ gap: 10 }}>
        {f.services.map((s) => (
          <View key={s.id} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt v="strong">{s.name}</Txt>
              {s.description ? <Txt v="caption">{s.description}</Txt> : null}
            </View>
            <Txt v="strong">{naira(s.priceKobo)}</Txt>
          </View>
        ))}
      </Card>

      <Card title="Contact and directions" style={{ gap: 10 }}>
        <Txt>{[f.address, f.city, f.state].filter(Boolean).join(", ")}</Txt>
        {f.lat != null && f.lng != null ? (
          <Button
            size="sm"
            variant="secondary"
            title="Directions"
            icon={Navigation}
            onPress={() =>
              openLink(`https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`)
            }
          />
        ) : null}
        {f.phone ? (
          <Button
            size="sm"
            variant="outline"
            title={f.phone}
            accessibilityLabel={`Call ${f.phone}`}
            icon={Phone}
            onPress={() => openLink(`tel:${f.phone!.replace(/\s/g, "")}`)}
          />
        ) : null}
        {f.email ? (
          <Button
            size="sm"
            variant="outline"
            title={f.email}
            accessibilityLabel={`Email ${f.email}`}
            icon={Mail}
            onPress={() => openLink(`mailto:${f.email}`)}
          />
        ) : null}
      </Card>

      <Card title="Opening hours">
        {[1, 2, 3, 4, 5, 6, 0].map((day) => (
          <Row
            key={day}
            label={DAYS[day]!}
            value={
              f.hours
                .filter((h) => h.day === day)
                .map((h) =>
                  h.open === "00:00" && h.close === "24:00"
                    ? "24 hours"
                    : `${h.open} to ${h.close}`,
                )
                .join(", ") || "Closed"
            }
          />
        ))}
      </Card>

      {f.insurers.length ? (
        <Card title="Insurance accepted" style={{ gap: 10 }}>
          <Wrap>
            {f.insurers.map((i) => (
              <Pill key={i.id} label={i.name} tone="soft" />
            ))}
          </Wrap>
          <Txt v="caption">
            Checked against evidence. Ask your insurer what your own plan covers.
          </Txt>
        </Card>
      ) : null}

      {f.branches.length ? (
        <Card title="Other branches" style={{ gap: 12 }}>
          {f.branches.map((b) => (
            <LinkText
              key={b.id}
              title={[b.name, b.city].filter(Boolean).join(", ")}
              onPress={() => router.push({ pathname: "/directory/[id]", params: { id: b.id } })}
            />
          ))}
        </Card>
      ) : null}

      {booking ? <BookSheet facility={f} onClose={() => setBooking(false)} /> : null}
    </Screen>
  );
}

function BookSheet({ facility: f, onClose }: { facility: LiveProfile; onClose: () => void }) {
  const { profile } = useStore();
  const { busy, run } = useAction();
  const [serviceId, setServiceId] = useState<string | null>(
    f.services.length === 1 ? f.services[0]!.id : null,
  );
  const [slot, setSlot] = useState("");
  const [phone, setPhone] = useState(profile.phone);
  const [note, setNote] = useState("");
  const [wanted, setWanted] = useState<Booking["paymentMethod"]>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Counts refused bookings, so the free times are checked again after one.
  const [attempt, setAttempt] = useState(0);

  const service = f.services.find((s) => s.id === serviceId);
  const methods = [
    ...(f.payment.platform && service?.priceKobo
      ? [{ value: "PLATFORM" as const, label: "Pay now through TakeHealth" }]
      : []),
    ...(f.payment.direct ? [{ value: "DIRECT" as const, label: "Pay at the visit" }] : []),
  ];
  const method = methods.find((m) => m.value === wanted)?.value ?? methods[0]?.value ?? null;

  const book = () =>
    run(async () => {
      setProblem(null);
      let made: Booking;
      try {
        made = await market.post<Booking>("/api/client/bookings", {
          facilityId: f.id,
          serviceId,
          scheduledAt: slot,
          paymentMethod: method,
          phone: phone.trim(),
          ...(note.trim() ? { note: note.trim() } : {}),
        });
      } catch (e) {
        setProblem(problemText(e));
        setSlot("");
        setAttempt((n) => n + 1);
        return;
      }
      onClose();
      router.push("/care");
      if (method === "DIRECT") return toast("Booking sent. The facility will confirm it.");
      // The booking stands even if this fails. Paying can be tried again from the list.
      await openCheckout(
        await market.post<Payment>(`/api/client/bookings/${made.id}/pay`, { fromApp: true }),
      );
    });

  return (
    <Sheet open title="Book a visit" onClose={onClose}>
      <View style={{ gap: 8 }}>
        <Txt v="label">Service</Txt>
        <ChipSelect
          options={f.services.map((s) => ({
            value: s.id as string | null,
            label: `${s.name}, ${naira(s.priceKobo)}`,
          }))}
          value={serviceId}
          onChange={(v) => {
            setServiceId(v);
            setSlot("");
          }}
        />
      </View>
      {serviceId ? (
        <SlotPicker
          key={`${serviceId}-${attempt}`}
          facilityId={f.id}
          serviceId={serviceId}
          slot={slot}
          onSlot={setSlot}
        />
      ) : null}
      {!serviceId ? null : methods.length ? (
        <View style={{ gap: 8 }}>
          <Txt v="label">How to pay</Txt>
          <ChipSelect options={methods} value={method!} onChange={setWanted} />
        </View>
      ) : (
        <Notice tone="warning">
          This service can't be booked online. Call the facility instead.
        </Notice>
      )}
      <Field
        label="Your phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <Field label="Note (optional)" value={note} onChangeText={setNote} multiline />
      <Txt v="caption">
        {f.name} will see your name, phone number and note. It can't see your health records.
      </Txt>
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      <Button
        title={
          method === "PLATFORM"
            ? `Book and pay ${naira(service?.priceKobo ?? null)}`
            : "Send booking"
        }
        loading={busy}
        disabled={!slot || !method || phone.trim().length < 7}
        onPress={() => void book()}
      />
    </Sheet>
  );
}
