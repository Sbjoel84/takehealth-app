import { useState } from "react";
import { Linking, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  CircleCheck,
  Mail,
  MapPin,
  Navigation,
  Phone,
} from "@/components/icons";
import { BookingSheet } from "@/components/booking";
import { FacilityRow, distanceLabel } from "@/components/facility";
import { Screen } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, DemoTag, EmptyState, Notice, Pill, Txt, Wrap } from "@/components/ui";
import { FACILITIES, getFacility } from "@/data/facilities";
import type { Facility } from "@/data/types";
import { formatNgn } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/matching";
import { store, useStore } from "@/lib/store";
import { radius, useColors } from "@/theme";

async function openDirections({ lat, lng, name }: Facility) {
  const label = encodeURIComponent(name);
  const native =
    Platform.OS === "ios"
      ? `https://maps.apple.com/?ll=${lat},${lng}&q=${label}`
      : `geo:${lat},${lng}?q=${lat},${lng}(${label})`;
  try {
    await Linking.openURL(native);
  } catch {
    // No maps app installed: use the browser.
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`).catch(
      () => toast("Couldn't open maps on this device"),
    );
  }
}

function CheckList({ items }: { items: string[] }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      {items.map((item) => (
        <View key={item} style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <CircleCheck size={17} color={colors.primary} />
          <Txt style={{ flex: 1 }}>{item}</Txt>
        </View>
      ))}
    </View>
  );
}

export default function FacilityDetail() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { savedFacilities } = useStore();
  const [booking, setBooking] = useState(false);
  const facility = getFacility(id);

  if (!facility) {
    return (
      <Screen back="Facility">
        <EmptyState
          icon={Building2}
          title="Facility not found"
          body="This facility isn't in the demo directory."
          action={<Button title="Open Find care" onPress={() => router.navigate("/find-care")} />}
        />
      </Screen>
    );
  }

  const saved = savedFacilities.includes(facility.id);
  const related = FACILITIES.filter(
    (f) => f.id !== facility.id && f.specialties.some((s) => facility.specialties.includes(s)),
  ).slice(0, 3);

  return (
    <Screen
      back={facility.name}
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            title="Request appointment"
            style={{ flex: 1 }}
            onPress={() => setBooking(true)}
          />
          <Button
            title={saved ? "Saved" : "Save"}
            icon={saved ? BookmarkCheck : Bookmark}
            variant={saved ? "secondary" : "outline"}
            onPress={() => {
              store.toggleSavedFacility(facility.id);
              toast(saved ? "Removed from saved facilities" : "Facility saved");
            }}
          />
        </View>
      }
    >
      <Image
        source={facility.image}
        accessible={false}
        contentFit="cover"
        style={{
          width: "100%",
          height: 190,
          borderRadius: radius.xl,
          backgroundColor: colors.muted,
        }}
      />
      <View style={{ gap: 8 }}>
        <Txt v="title">{facility.name}</Txt>
        <Txt v="muted">
          {FACILITY_TYPE_LABELS[facility.type]} · {facility.area}, {facility.city} ·{" "}
          {distanceLabel(facility)}
        </Txt>
        <Wrap>
          <DemoTag />
          <Pill
            label={
              facility.verification === "verified"
                ? "Verified listing (demo)"
                : "Verification pending"
            }
            tone={facility.verification === "verified" ? "soft" : "amber"}
          />
          {facility.wheelchairAccessible ? <Pill label="Wheelchair accessible" /> : null}
        </Wrap>
      </View>

      {facility.availability === "unconfirmed" ? (
        <Notice tone="warning">
          Current availability isn't confirmed. Contact the facility before you travel.
        </Notice>
      ) : null}

      <Card title="Before you go" style={{ gap: 2 }}>
        <Txt v="strong">{facility.openNow ? "Listed as open now" : "Listed as closed now"}</Txt>
        <Txt v="muted">{facility.hours}</Txt>
        <Txt v="strong" style={{ marginTop: 10 }}>
          {formatNgn(facility.estimatedConsultationCostNgn)}
        </Txt>
        <Txt v="muted">Estimated consultation cost. It can vary by service.</Txt>
        <Txt v="strong" style={{ marginTop: 10 }}>
          {facility.referralRequired ? "Referral letter required" : "No referral needed"}
        </Txt>
      </Card>

      <Card title="Specialties">
        <Wrap>
          {facility.specialties.map((s) => (
            <Pill key={s} label={s} tone="soft" />
          ))}
        </Wrap>
      </Card>
      <Card title="Services">
        <CheckList items={facility.services} />
      </Card>
      <Card title="Tests on site">
        <CheckList items={facility.diagnostics} />
      </Card>
      <Card title="Equipment" style={{ gap: 4 }}>
        <Wrap>
          {facility.equipment.map((e) => (
            <Pill key={e} label={e} />
          ))}
        </Wrap>
        <Txt v="caption" style={{ marginTop: 8 }}>
          Listed equipment may not be in service today. Ask when you call.
        </Txt>
      </Card>

      <Card title="Contact and location" style={{ gap: 10 }}>
        {[
          { icon: MapPin, text: `${facility.address}, ${facility.area}, ${facility.city}` },
          { icon: Phone, text: facility.phone },
          { icon: Mail, text: facility.email },
        ].map(({ icon: Icon, text }) => (
          <View key={text} style={{ flexDirection: "row", gap: 10 }}>
            <Icon size={18} color={colors.primary} style={{ marginTop: 2 }} />
            <Txt selectable style={{ flex: 1 }}>
              {text}
            </Txt>
          </View>
        ))}
        <Txt v="caption">
          This is a fictional facility, so its phone number and email don't work.
        </Txt>
        <Button
          size="sm"
          variant="secondary"
          title="Open area in maps"
          icon={Navigation}
          onPress={() => void openDirections(facility)}
        />
      </Card>

      {related.length ? (
        <Card title="Similar facilities" style={{ gap: 8 }}>
          {related.map((f) => (
            <FacilityRow key={f.id} facility={f} />
          ))}
        </Card>
      ) : null}

      {booking ? <BookingSheet facility={facility} onClose={() => setBooking(false)} /> : null}
    </Screen>
  );
}
