import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import {
  Activity,
  FileText,
  FlaskConical,
  Pill as PillIcon,
  Plus,
  ScanLine,
  type LucideIcon,
} from "@/components/icons";
import { Screen, Sheet } from "@/components/layout";
import { toast } from "@/components/toast";
import { TrendChart } from "@/components/trend-chart";
import {
  Button,
  Card,
  ChipSelect,
  EmptyState,
  Field,
  IconTile,
  PageHeader,
  Txt,
} from "@/components/ui";
import type { HealthRecordRef, MeasurementSource, MeasurementType } from "@/data/types";
import { formatDate } from "@/lib/format";
import { MEASUREMENTS, MEASUREMENT_TYPES, parseReading } from "@/lib/measurements";
import { computeBmi, store, useStore } from "@/lib/store";
import { useColors } from "@/theme";

const RECORD_ICONS: Record<HealthRecordRef["kind"], LucideIcon> = {
  lab_result: FlaskConical,
  imaging: ScanLine,
  prescription: PillIcon,
  document: FileText,
};

const TYPE_OPTIONS = MEASUREMENT_TYPES.map((value) => ({
  value,
  label: MEASUREMENTS[value].label,
}));
const SOURCE_OPTIONS: { value: MeasurementSource; label: string }[] = [
  { value: "manual", label: "I measured it" },
  { value: "device", label: "Read from a device" },
  { value: "estimate", label: "Estimate" },
];

export default function MyHealth() {
  const colors = useColors();
  const { measurements, records } = useStore();
  const [adding, setAdding] = useState(false);
  const bmi = computeBmi(measurements);

  const trends = MEASUREMENT_TYPES.map((type) =>
    measurements
      .filter((m) => m.type === type)
      .slice(0, 12)
      .reverse(),
  ).filter((readings) => readings.length > 0);

  return (
    <Screen>
      <PageHeader title="My health" subtitle="Your readings and records." />
      <Button title="Add a reading" icon={Plus} onPress={() => setAdding(true)} />

      {trends.length ? (
        <Card title="Trends" style={{ gap: 14 }}>
          <Txt v="caption">Tap a chart to see an earlier reading.</Txt>
          <View style={{ gap: 26 }}>
            {trends.map((readings) => (
              <TrendChart key={readings[0]!.type} readings={readings} />
            ))}
          </View>
        </Card>
      ) : (
        <EmptyState
          icon={Activity}
          title="No readings yet"
          body="Add your first measurement to start a trend. Your phone doesn't measure these for you."
        />
      )}

      {bmi ? (
        <Card title="Body mass index">
          <Txt v="title">{bmi.value}</Txt>
          <Txt v="caption">
            Calculated from your latest height ({bmi.heightCm} cm) and weight ({bmi.weightKg} kg).
          </Txt>
        </Card>
      ) : null}

      <Card title="Records and documents">
        {records.length ? (
          <View style={{ gap: 16 }}>
            {records.map((r) => (
              <View key={r.id} style={{ flexDirection: "row", gap: 12 }}>
                <IconTile icon={RECORD_ICONS[r.kind]} />
                <View style={{ flex: 1 }}>
                  <Txt v="strong">{r.title}</Txt>
                  <Txt v="caption">
                    {r.facilityName} · {formatDate(r.date)}
                  </Txt>
                  <Txt v="caption" style={{ color: colors.foreground }}>
                    {r.summary}
                  </Txt>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Txt v="muted">
            No records yet. In the finished app, facilities can add them with your consent.
          </Txt>
        )}
      </Card>

      <Button
        title="Prepare a visit summary"
        variant="secondary"
        onPress={() => router.push("/summary")}
      />
      <Button
        title="View appointments"
        variant="outline"
        onPress={() => router.push("/appointments")}
      />

      {adding ? <AddReading onClose={() => setAdding(false)} /> : null}
    </Screen>
  );
}

function AddReading({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<MeasurementType>("blood_pressure");
  const [value, setValue] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [source, setSource] = useState<MeasurementSource>("manual");
  const [submitted, setSubmitted] = useState(false);

  const info = MEASUREMENTS[type];
  const isBp = type === "blood_pressure";
  const parsed = parseReading(type, value);
  const parsed2 = isBp ? parseReading(type, diastolic) : null;
  const rangeError = `Enter a number from ${info.min} to ${info.max}`;
  const valueError = parsed == null ? rangeError : null;
  const diastolicError = !isBp
    ? null
    : parsed2 == null
      ? rangeError
      : parsed != null && parsed2 >= parsed
        ? "This should be lower than the top number"
        : null;

  const save = () => {
    setSubmitted(true);
    if (parsed == null || valueError || diastolicError) return;
    store.addMeasurement({
      type,
      value: parsed,
      ...(parsed2 != null ? { value2: parsed2 } : null),
      unit: info.unit,
      source,
    });
    onClose();
    toast("Reading saved");
  };

  return (
    <Sheet open title="Add a reading" onClose={onClose}>
      <View style={{ gap: 8 }}>
        <Txt v="label">What did you measure?</Txt>
        <ChipSelect
          options={TYPE_OPTIONS}
          value={type}
          onChange={(next) => {
            setType(next);
            setValue("");
            setDiastolic("");
            setSubmitted(false);
          }}
        />
      </View>
      <Field
        label={isBp ? "Top number, systolic (mmHg)" : `${info.label} (${info.unit})`}
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder={info.placeholder}
        error={submitted ? valueError : null}
      />
      {isBp ? (
        <Field
          label="Bottom number, diastolic (mmHg)"
          value={diastolic}
          onChangeText={setDiastolic}
          keyboardType="decimal-pad"
          placeholder="84"
          error={submitted ? diastolicError : null}
        />
      ) : null}
      <View style={{ gap: 8 }}>
        <Txt v="label">Where did it come from?</Txt>
        <ChipSelect options={SOURCE_OPTIONS} value={source} onChange={setSource} />
      </View>
      <Button title="Save reading" onPress={save} />
    </Sheet>
  );
}
