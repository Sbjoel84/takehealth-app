import { SYMPTOM_CATEGORIES } from "@/data/mockData";
import type { Appointment, AssessmentResult, NotificationItem } from "@/data/types";
import type { OutboxItem, RemoteState, RemoteSubmission } from "@/lib/api";
import { formatClock, formatDayMonth, toDateKey } from "@/lib/format";
import type { AccountData } from "@/lib/store";

/** Turns what is in the store into what the server keeps, and back. Pure functions only. */

const now = () => new Date().toISOString();

export const profileItem = (d: AccountData): OutboxItem => ({
  kind: "PROFILE",
  ref: "profile",
  capturedAt: now(),
  data: {
    profile: d.profile,
    medical: d.medical,
    consents: d.consents,
    savedFacilities: d.savedFacilities,
  },
});

/** Includes the questions as they were asked, so a reviewer can read the answers. */
export const assessmentItem = (a: AssessmentResult): OutboxItem => ({
  kind: "ASSESSMENT",
  ref: a.id,
  capturedAt: a.createdAt,
  data: {
    ...a,
    questions: (SYMPTOM_CATEGORIES.find((c) => c.id === a.answers.category)?.followUps ?? []).map(
      (q) => ({
        question: q.question,
        answer: a.answers.followUps[q.id] ?? "Not answered",
      }),
    ),
  },
});

export const appointmentItem = (a: Appointment): OutboxItem => ({
  kind: "APPOINTMENT_REQUEST",
  ref: a.id,
  capturedAt: now(),
  data: {
    id: a.id,
    facilityId: a.facilityId,
    facilityName: a.facilityName,
    reason: a.reason,
    preferredDate: a.preferredDate,
    preferredTime: a.preferredTime,
    note: a.note,
    createdAt: a.createdAt,
    idempotencyKey: a.idempotencyKey,
    cancelled: a.status === "cancelled",
  },
});

function toAppointment(s: Extract<RemoteSubmission, { kind: "APPOINTMENT_REQUEST" }>): Appointment {
  const { cancelled, ...request } = s.data;
  const at = s.visit?.scheduledAt ? new Date(s.visit.scheduledAt) : null;
  // While a new time is waiting for approval, show the time that was asked for.
  const settled = at && s.visit?.status !== "awaiting_confirmation";
  return {
    ...request,
    status: s.visit?.status ?? (cancelled ? "cancelled" : "requested"),
    ...(settled ? { preferredDate: toDateKey(at), preferredTime: formatClock(at) } : {}),
    ...(s.visit?.providerName ? { providerName: s.visit.providerName } : {}),
    ...(s.message ? { message: s.message } : {}),
  };
}

/** `base` with every value `top` has an answer for. */
const over = <T extends object>(base: T, top: Partial<T>): T => ({
  ...base,
  ...(Object.fromEntries(Object.entries(top).filter(([, v]) => v)) as Partial<T>),
});

/**
 * Brings in what someone told the website. Until they send a profile from the app, the website's
 * record is the best there is. After that the app's answers win and the record only fills gaps.
 * Medical entries are then left alone, or one they removed here would keep coming back.
 */
function withRecord(
  { profile, medical }: Pick<AccountData, "profile" | "medical">,
  record: NonNullable<RemoteState["record"]>,
  fromApp: boolean,
): Pick<AccountData, "profile" | "medical"> {
  const known = over(profile, record.profile);
  const preferences = over(profile.preferences, { appointmentTimes: record.appointmentTimes });
  if (fromApp) {
    return {
      medical,
      profile: { ...over(known, profile), preferences: over(preferences, profile.preferences) },
    };
  }
  const items = (kind: string, entries: { label: string; detail?: string }[]) =>
    entries.map((e, i) => ({ id: `record-${kind}-${i}`, status: "known" as const, ...e }));
  return {
    profile: { ...known, preferences },
    medical: {
      ...medical,
      allergies: items(
        "allergy",
        record.allergies.map((label) => ({ label })),
      ),
      history: items(
        "history",
        record.history.map((detail) => ({ label: "From your registration", detail })),
      ),
    },
  };
}

const teamVisit = (v: NonNullable<RemoteState["visits"]>[number]): Appointment => {
  const at = new Date(v.scheduledAt);
  return {
    id: v.id,
    facilityId: v.serviceId ? `service-${v.serviceId}` : "",
    facilityName: "TakeHealth",
    reason: v.serviceTitle ?? "Visit with TakeHealth",
    preferredDate: toDateKey(at),
    preferredTime: formatClock(at),
    status: v.status,
    createdAt: v.createdAt,
    idempotencyKey: `team:${v.id}`,
    providerName: v.providerName,
    ...(v.cancelReason ? { message: v.cancelReason } : {}),
    byTeam: true,
  };
};

const TITLES: Record<string, string> = {
  REGISTRATION_SUBMITTED: "Registration received",
  REGISTRATION_APPROVED: "Registration approved",
  PROVIDER_ASSIGNED: "Provider assigned",
  APPOINTMENT_SCHEDULED: "Visit scheduled",
  APPOINTMENT_CONFIRMED: "Visit confirmed",
  APPOINTMENT_RESCHEDULED: "Visit moved",
  APPOINTMENT_CANCELLED: "Visit cancelled",
  APPOINTMENT_COMPLETED: "Visit completed",
  APPOINTMENT_DECLINED: "Visit not arranged",
  BOOKING_RECEIVED: "New booking",
  PAYMENT_RECEIVED: "Payment received",
  PAYMENT_REFUNDED: "Payment refunded",
  PAYMENT_PROBLEM: "Check your payment",
  SUBSCRIPTION_REMINDER: "Your plan ends soon",
  SUBSCRIPTION_UPDATED: "Your plan",
  INSURANCE_UPDATED: "Insurance",
  ORDER_UPDATED: "Your order",
  APPLICATION_UPDATED: "Facility application",
  LICENCE_REMINDER: "Licence expiring",
  SUBMISSION_REVIEWED: "Message from TakeHealth",
  RECEIPT_UPLOADED: "Receipt received",
  PLAN_ACTIVATED: "Your plan is active",
  PLAN_DECLINED: "Payment not accepted",
  DOCUMENT_SHARED: "New document",
  DOCUMENT_VERIFIED: "Document accepted",
};

const notificationKind = (type: string): NotificationItem["kind"] =>
  /APPOINTMENT|PROVIDER/.test(type)
    ? "appointment"
    : type.startsWith("DOCUMENT_")
      ? "document"
      : /^(PLAN_|RECEIPT_)/.test(type)
        ? "order"
        : "system";

const newestFirst =
  <T>(date: (item: T) => string) =>
  (a: T, b: T) =>
    date(b).localeCompare(date(a));

/**
 * The server's copy, with anything still waiting to be sent kept on top of it.
 * Also restores everything when someone signs in on a new phone.
 */
export function mergeRemote(local: AccountData, remote: RemoteState): AccountData {
  const waiting = new Set(local.outbox.map((i) => `${i.kind}:${i.ref}`));
  const isWaiting = (kind: OutboxItem["kind"], ref: string) => waiting.has(`${kind}:${ref}`);
  const settled = remote.submissions.filter((s) => !isWaiting(s.kind, s.ref));
  const of = <K extends RemoteSubmission["kind"]>(kind: K) =>
    settled.filter((s): s is Extract<RemoteSubmission, { kind: K }> => s.kind === kind);

  const profile = of("PROFILE")[0]?.data;
  const about = { profile: local.profile, medical: local.medical, ...profile };
  const assessment = [
    ...of("ASSESSMENT").map(({ data: { questions: _questions, ...a } }) => a as AssessmentResult),
    ...(local.assessment && isWaiting("ASSESSMENT", local.assessment.id) ? [local.assessment] : []),
  ].sort(newestFirst((a) => a.createdAt))[0];
  const read = new Set(local.notifications.filter((n) => n.read).map((n) => n.id));

  return {
    ...local,
    ...profile,
    ...(remote.record
      ? withRecord(about, remote.record, !!profile || isWaiting("PROFILE", "profile"))
      : null),
    assessment: assessment ?? null,
    measurements: [
      ...local.measurements.filter((m) => isWaiting("READING", m.id)),
      ...of("READING").map((s) => s.data),
    ].sort(newestFirst((m) => m.recordedAt)),
    appointments: [
      ...local.appointments.filter((a) => isWaiting("APPOINTMENT_REQUEST", a.id)),
      ...of("APPOINTMENT_REQUEST").map(toAppointment),
      ...(remote.visits ?? []).map(teamVisit),
    ].sort(newestFirst((a) => a.createdAt)),
    shares: [
      ...local.shares.filter((s) => isWaiting("SUMMARY_SHARE", s.id)),
      ...of("SUMMARY_SHARE").map(({ data }) => ({
        id: data.id,
        facilityId: data.facilityId,
        sections: data.sections.map((s) => s.title),
        sharedAt: data.sharedAt,
      })),
    ].sort(newestFirst((s) => s.sharedAt)),
    notifications: remote.activity.map((a): NotificationItem => ({
      id: a.id,
      title: TITLES[a.type] ?? "Update",
      body: a.message,
      time: `${formatDayMonth(a.createdAt)}, ${formatClock(new Date(a.createdAt))}`,
      read: read.has(a.id),
      kind: notificationKind(a.type),
    })),
    registration: remote.registration?.status ?? null,
    unreadMessages: remote.unreadMessages ?? 0,
  };
}
