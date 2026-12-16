/**
 * TakeHealth shared domain types.
 *
 * Naming follows HL7 FHIR resource concepts where useful (Patient, Observation,
 * Appointment, Consent, DiagnosticReport) so the mock layer can be swapped for
 * a real FHIR-compatible backend later without reshaping the UI.
 */

import type { ImageSource } from "expo-image";

export type FacilityType =
  "hospital" | "specialist_clinic" | "primary_care" | "diagnostic_centre" | "maternity_home";

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  image: ImageSource | number;
  address: string;
  area: string;
  city: string;
  /** Kilometres from the demo user's area. null = not supplied by the directory. */
  distanceKm: number | null;
  specialties: string[];
  /** Clinical and support services actually offered. */
  services: string[];
  /** Diagnostic tests available on site. */
  diagnostics: string[];
  /** Owned equipment relevant to matching. Ownership ≠ current serviceability. */
  equipment: string[];
  hours: string;
  /** Directory claims the facility is open right now (demo snapshot). */
  openNow: boolean;
  verification: "verified" | "pending_verification";
  /** Live availability is never assumed: confirmed_open is a demo snapshot. */
  availability: "confirmed_open" | "unconfirmed";
  estimatedConsultationCostNgn: number | null;
  wheelchairAccessible: boolean;
  referralRequired: boolean;
  phone: string;
  email: string;
  lat: number;
  lng: number;
}

export type MatchLabel = "strong" | "alternative" | "availability_unconfirmed";

export interface MatchResult {
  facility: Facility;
  score: number;
  matchLabel: MatchLabel;
  reasons: string[];
}

export interface CareNeed {
  concern: string;
  specialty: string;
  requiredServices: string[];
  requiredDiagnostics: string[];
  requiredEquipment: string[];
  urgency: "emergency" | "urgent" | "routine";
}

export interface MedicalItem {
  id: string;
  label: string;
  status: "known" | "unknown";
  detail?: string;
}

export interface MedicalProfile {
  allergies: MedicalItem[];
  medications: MedicalItem[];
  conditions: MedicalItem[];
  history: MedicalItem[];
  procedures: MedicalItem[];
  familyHistory: MedicalItem[];
}

export type MeasurementType =
  | "blood_pressure"
  | "heart_rate"
  | "temperature"
  | "weight"
  | "height"
  | "spo2"
  | "body_fat"
  | "muscle_mass";

export type MeasurementSource = "manual" | "device" | "estimate" | "verified";

/** FHIR-flavoured Observation: value, unit, issued timestamp, provenance. */
export interface Measurement {
  id: string;
  type: MeasurementType;
  value: number;
  /** Second value for blood pressure (diastolic). */
  value2?: number;
  unit: string;
  recordedAt: string;
  source: MeasurementSource;
}

export type AppointmentStatus =
  | "draft"
  | "requested"
  | "awaiting_confirmation"
  | "confirmed"
  | "rescheduled"
  | "cancelled"
  | "completed";

export interface Appointment {
  id: string;
  facilityId: string;
  facilityName: string;
  reason: string;
  preferredDate: string;
  preferredTime: string;
  status: AppointmentStatus;
  createdAt: string;
  /** Demo idempotency key protecting against duplicate submissions. */
  idempotencyKey: string;
  note?: string;
  /** Who TakeHealth booked the visit with, once confirmed. */
  providerName?: string;
  /** Why a request was declined. */
  message?: string;
  /** Arranged by TakeHealth's team on the website, so only they can change it. */
  byTeam?: boolean;
}

export interface ConsentRecord {
  shareSummaryWithFacility: boolean;
  shareMeasurementsWithFacility: boolean;
  allowServiceMessages: boolean;
  allowResearchUse: boolean;
  updatedAt: string | null;
}

export interface Profile {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: "female" | "male" | "non_binary" | "prefer_not_to_say" | "";
  area: string;
  preferredLanguage: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  preferences: {
    facilityType: string;
    services: string[];
    consultationMethod: "in_person" | "video" | "home_visit" | "no_preference";
    accessibilityNeeds: string;
    appointmentTimes: string;
    budget: string;
    insurance: string;
  };
}

export interface AssessmentAnswers {
  concern: string;
  category: string;
  startedWhen: string;
  severity: number;
  followUps: Record<string, string>;
  relevantHistory: string;
  measurementsUsed: string[];
}

export interface AssessmentResult {
  id: string;
  answers: AssessmentAnswers;
  need: CareNeed;
  triageNote: string;
  createdAt: string;
}

export interface Session {
  mode: "guest" | "account";
  displayName: string;
  email: string;
}

/** A visit summary the person agreed to share. */
export interface SummaryShare {
  id: string;
  facilityId: string;
  sections: string[];
  sharedAt: string;
}

export interface HealthRecordRef {
  id: string;
  kind: "lab_result" | "imaging" | "prescription" | "document";
  title: string;
  facilityName: string;
  date: string;
  summary: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: "appointment" | "sync" | "record" | "system" | "document" | "order";
}
