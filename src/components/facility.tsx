import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { ChevronRight } from "@/components/icons";
import { Button, Card, MatchPill, Pill, Txt } from "@/components/ui";
import type { Facility, MatchResult } from "@/data/types";
import { formatNgn } from "@/lib/format";
import { createStyles, fonts, radius, useColors } from "@/theme";

export const openFacility = (id: string) =>
  router.push({ pathname: "/facilities/[id]", params: { id } });

export const openProduct = (id: string) =>
  router.push({ pathname: "/products/[id]", params: { id } });

export const distanceLabel = (f: Facility) =>
  f.distanceKm != null ? `${f.distanceKm} km` : "Distance unknown";

export function FacilityImage({
  facility,
  size,
}: {
  facility?: Pick<Facility, "image">;
  size: number;
}) {
  const colors = useColors();
  return (
    <Image
      source={facility?.image}
      accessible={false}
      contentFit="cover"
      style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.muted }}
    />
  );
}

/** Compact tappable facility row. */
export function FacilityRow({ facility }: { facility: Facility }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${facility.name}, ${facility.area}, ${distanceLabel(facility)}`}
      onPress={() => openFacility(facility.id)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.secondary }]}
    >
      <FacilityImage facility={facility} size={46} />
      <View style={{ flex: 1 }}>
        <Txt v="strong" numberOfLines={1}>
          {facility.name}
        </Txt>
        <Txt v="caption">
          {facility.area} · {distanceLabel(facility)}
        </Txt>
      </View>
      <ChevronRight size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

/** Ranked match with the reasons behind it. */
export function MatchCard({
  result,
  saved,
  onToggleSave,
}: {
  result: MatchResult;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const { facility, score, matchLabel, reasons } = result;
  return (
    <Card style={{ padding: 14, gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <FacilityImage facility={facility} size={78} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="heading" style={{ fontSize: 15.5, lineHeight: 21 }}>
            {facility.name}
          </Txt>
          <Txt v="caption">
            {facility.area} · {distanceLabel(facility)} ·{" "}
            {facility.openNow ? "Open now" : "Closed now"}
          </Txt>
          <Txt v="caption" style={{ fontFamily: fonts.bold, color: colors.primary }}>
            {score}% fit · about {formatNgn(facility.estimatedConsultationCostNgn)}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <MatchPill label={matchLabel} />
        {facility.verification === "pending_verification" ? (
          <Pill label="Verification pending" />
        ) : null}
      </View>
      <View style={styles.reasons}>
        {/* The first reason restates the match pill above. */}
        {reasons.slice(1, 5).map((reason) => (
          <View key={reason} style={{ flexDirection: "row", gap: 8 }}>
            <View style={styles.dot} />
            <Txt v="caption" style={{ flex: 1 }}>
              {reason}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          size="sm"
          title="View details"
          accessibilityLabel={`View details for ${facility.name}`}
          style={{ flex: 1 }}
          onPress={() => openFacility(facility.id)}
        />
        <Button
          size="sm"
          variant={saved ? "secondary" : "outline"}
          title={saved ? "Saved" : "Save"}
          accessibilityLabel={
            saved ? `Remove ${facility.name} from saved` : `Save ${facility.name}`
          }
          onPress={onToggleSave}
        />
      </View>
    </Card>
  );
}

const useStyles = createStyles((colors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reasons: { gap: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.leaf, marginTop: 6 },
}));
