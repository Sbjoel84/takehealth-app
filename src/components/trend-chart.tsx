import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { Txt } from "@/components/ui";
import type { Measurement } from "@/data/types";
import { formatDate } from "@/lib/format";
import { MEASUREMENTS, SOURCE_LABELS, formatReading } from "@/lib/measurements";
import { useColors } from "@/theme";

const HEIGHT = 84;
const PAD = 8;

/**
 * Line chart of one measurement type. `readings` are oldest first and must not
 * be empty. Points are placed by date; tapping shows the nearest reading.
 */
export function TrendChart({ readings }: { readings: Measurement[] }) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const latest = readings[readings.length - 1]!;
  const selected = readings.find((r) => r.id === picked) ?? latest;
  const { label } = MEASUREMENTS[latest.type];
  const dual = latest.type === "blood_pressure";

  const values = readings.flatMap((r) => (r.value2 == null ? [r.value] : [r.value, r.value2]));
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const times = readings.map((r) => Date.parse(r.recordedAt));
  const timeSpan = times[times.length - 1]! - times[0]!;

  const x = (i: number) =>
    timeSpan === 0 ? width / 2 : PAD + ((times[i]! - times[0]!) / timeSpan) * (width - PAD * 2);
  const y = (v: number) =>
    span === 0 ? HEIGHT / 2 : HEIGHT - PAD - ((v - min) / span) * (HEIGHT - PAD * 2);

  const series = [
    { name: "Systolic", color: colors.series1, get: (r: Measurement) => r.value },
    ...(dual
      ? [{ name: "Diastolic", color: colors.series2, get: (r: Measurement) => r.value2 ?? r.value }]
      : []),
  ];
  const selectedX = x(readings.indexOf(selected));

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Txt v="label">{label}</Txt>
        <Txt v="strong">{formatReading(selected)}</Txt>
      </View>
      {/* One reading is not a trend, so show just the value. */}
      {readings.length < 2 ? null : (
        <Pressable
          accessibilityRole="image"
          accessibilityLabel={`${label} trend: ${readings
            .map((r) => `${formatReading(r)} on ${formatDate(r.recordedAt)}`)
            .join(", ")}`}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onPress={(e) => {
            const at = e.nativeEvent.locationX;
            const distance = (i: number) => Math.abs(x(i) - at);
            const nearest = readings.reduce(
              (best, _, i) => (distance(i) < distance(best) ? i : best),
              0,
            );
            setPicked(readings[nearest]!.id);
          }}
          style={{ height: HEIGHT }}
        >
          {width > 0 ? (
            <Svg width={width} height={HEIGHT} style={{ pointerEvents: "none" }}>
              <Line
                x1={0}
                x2={width}
                y1={HEIGHT - 1}
                y2={HEIGHT - 1}
                stroke={colors.border}
                strokeWidth={1}
              />
              <Line
                x1={selectedX}
                x2={selectedX}
                y1={0}
                y2={HEIGHT}
                stroke={colors.inputBorder}
                strokeWidth={1}
              />
              {series.map((s) => (
                <Polyline
                  key={s.name}
                  points={readings.map((r, i) => `${x(i)},${y(s.get(r))}`).join(" ")}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
              {series.map((s) => (
                <Circle
                  key={s.name}
                  cx={selectedX}
                  cy={y(s.get(selected))}
                  r={5}
                  fill={s.color}
                  stroke={colors.card}
                  strokeWidth={2}
                />
              ))}
            </Svg>
          ) : null}
        </Pressable>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 2 }}>
        {dual && readings.length > 1
          ? series.map((s) => (
              <View key={s.name} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: s.color }} />
                <Txt v="caption">{s.name}</Txt>
              </View>
            ))
          : null}
        <Txt v="caption">
          {formatDate(selected.recordedAt)} · {SOURCE_LABELS[selected.source]}
        </Txt>
      </View>
    </View>
  );
}
