import type { Measurement, MeasurementSource, MeasurementType } from "@/data/types";

/** `min`/`max` reject typos (e.g. 1280 for 128); they are not clinical ranges. */
export const MEASUREMENTS: Record<
  MeasurementType,
  { label: string; unit: string; placeholder: string; min: number; max: number }
> = {
  blood_pressure: { label: "Blood pressure", unit: "mmHg", placeholder: "128", min: 40, max: 300 },
  heart_rate: { label: "Heart rate", unit: "bpm", placeholder: "74", min: 20, max: 260 },
  temperature: { label: "Temperature", unit: "°C", placeholder: "36.8", min: 25, max: 45 },
  weight: { label: "Weight", unit: "kg", placeholder: "78.4", min: 1, max: 400 },
  height: { label: "Height", unit: "cm", placeholder: "165", min: 30, max: 250 },
  spo2: { label: "Oxygen (SpO₂)", unit: "%", placeholder: "98", min: 40, max: 100 },
  body_fat: { label: "Body fat", unit: "%", placeholder: "28", min: 2, max: 75 },
  muscle_mass: { label: "Muscle mass", unit: "kg", placeholder: "24.6", min: 5, max: 120 },
};

export const MEASUREMENT_TYPES = Object.keys(MEASUREMENTS) as MeasurementType[];

export const SOURCE_LABELS: Record<MeasurementSource, string> = {
  manual: "entered manually",
  device: "from a device",
  estimate: "estimate",
  verified: "clinically verified",
};

export function formatReading(m: Measurement): string {
  return m.type === "blood_pressure" ? `${m.value}/${m.value2} ${m.unit}` : `${m.value} ${m.unit}`;
}

/** Accepts a decimal comma as well as a point; null when not a plausible number. */
export function parseReading(type: MeasurementType, raw: string): number | null {
  const value = Number(raw.trim().replace(",", "."));
  const { min, max } = MEASUREMENTS[type];
  return raw.trim() && Number.isFinite(value) && value >= min && value <= max ? value : null;
}
