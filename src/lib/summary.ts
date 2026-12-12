import { SYMPTOM_CATEGORIES } from "@/data/mockData";
import type { MedicalItem } from "@/data/types";
import { formatDate } from "@/lib/format";
import { MEASUREMENTS, MEASUREMENT_TYPES, SOURCE_LABELS, formatReading } from "@/lib/measurements";
import { latestMeasurements, type StoreState } from "@/lib/store";

export interface SummarySection {
  id: string;
  title: string;
  lines: string[];
}

const medicalLine = (item: MedicalItem) =>
  item.status === "unknown"
    ? `${item.label}: unknown, to confirm`
    : item.detail
      ? `${item.label} (${item.detail})`
      : item.label;

type SummarySource = Pick<StoreState, "assessment" | "medical" | "measurements" | "records">;

/** Sections of the pre-consultation summary. Sections with nothing recorded are left out. */
export function buildSummary({
  assessment,
  medical,
  measurements,
  records,
}: SummarySource): SummarySection[] {
  const latest = latestMeasurements(measurements);
  const questions =
    SYMPTOM_CATEGORIES.find((c) => c.id === assessment?.answers.category)?.followUps ?? [];

  const sections: SummarySection[] = [
    {
      id: "symptoms",
      title: "Symptoms",
      lines: assessment
        ? [
            `${assessment.answers.concern}, assessed ${formatDate(assessment.createdAt)}`,
            `Started: ${assessment.answers.startedWhen}`,
            `Severity: ${assessment.answers.severity} out of 10`,
            ...questions.map(
              (q) => `${q.question} ${assessment.answers.followUps[q.id] ?? "Not answered"}`,
            ),
            ...(assessment.answers.relevantHistory
              ? [`Notes: ${assessment.answers.relevantHistory}`]
              : []),
          ]
        : [],
    },
    { id: "allergies", title: "Allergies", lines: medical.allergies.map(medicalLine) },
    { id: "medications", title: "Current medicines", lines: medical.medications.map(medicalLine) },
    {
      id: "history",
      title: "Medical history",
      lines: [
        ...medical.conditions.map(medicalLine),
        ...medical.history.map(medicalLine),
        ...medical.procedures.map(medicalLine),
        ...medical.familyHistory.map((i) => `Family: ${medicalLine(i)}`),
      ],
    },
    {
      id: "readings",
      title: "Latest readings",
      lines: MEASUREMENT_TYPES.flatMap((type) => {
        const m = latest[type];
        return m
          ? [
              `${MEASUREMENTS[type].label}: ${formatReading(m)} on ${formatDate(m.recordedAt)}, ${SOURCE_LABELS[m.source]}`,
            ]
          : [];
      }),
    },
    {
      id: "results",
      title: "Records and test results",
      lines: records.map((r) => `${r.title}, ${formatDate(r.date)}: ${r.summary}`),
    },
  ];
  return sections.filter((s) => s.lines.length > 0);
}

export function summaryToText(
  patient: string,
  recipient: string,
  sections: SummarySection[],
  notes: string,
) {
  const blocks = sections.map(
    (s) => `${s.title.toUpperCase()}\n${s.lines.map((l) => `- ${l}`).join("\n")}`,
  );
  if (notes.trim()) blocks.push(`PATIENT NOTES\n${notes.trim()}`);
  return [
    "TakeHealth pre-consultation summary (prototype)",
    `Patient: ${patient}\nPrepared for: ${recipient}`,
    ...blocks,
  ].join("\n\n");
}
