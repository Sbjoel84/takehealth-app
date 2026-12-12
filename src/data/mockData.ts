import type {
  Appointment,
  ConsentRecord,
  HealthRecordRef,
  MedicalItem,
  Measurement,
  NotificationItem,
  Profile,
} from "./types";

/**
 * FICTIONAL DEMONSTRATION DATA.
 * This person, their records and readings are invented for the prototype.
 * Everything is labelled as demo in the UI.
 */

export const DEMO_PROFILE: Profile = {
  fullName: "Adaeze Okafor",
  email: "adaeze.demo@takehealth.ng",
  phone: "+234 803 000 0000",
  dateOfBirth: "1990-04-12",
  gender: "female",
  area: "Yaba, Lagos",
  preferredLanguage: "English",
  emergencyContactName: "Chidi Okafor (brother)",
  emergencyContactPhone: "+234 805 111 2222",
  preferences: {
    facilityType: "no_preference",
    services: ["General Consultation"],
    consultationMethod: "in_person",
    accessibilityNeeds: "None",
    appointmentTimes: "Mornings",
    budget: "₦15,000 – ₦40,000 per consultation",
    insurance: "DemoHealth HMO (fictional)",
  },
};

export const DEMO_MEDICAL_PROFILE: {
  allergies: MedicalItem[];
  medications: MedicalItem[];
  conditions: MedicalItem[];
  history: MedicalItem[];
  procedures: MedicalItem[];
  familyHistory: MedicalItem[];
} = {
  allergies: [
    { id: "al-1", label: "Penicillin", status: "known", detail: "Rash and swelling" },
    { id: "al-2", label: "Peanuts", status: "known", detail: "Mild itching" },
  ],
  medications: [
    { id: "med-1", label: "Amlodipine 5mg", status: "known", detail: "Once daily, since Mar 2025" },
  ],
  conditions: [
    { id: "con-1", label: "High blood pressure", status: "known", detail: "Diagnosed Mar 2025" },
    { id: "con-2", label: "Sickle cell status", status: "unknown" },
  ],
  history: [{ id: "his-1", label: "Typhoid treatment", status: "known", detail: "2023" }],
  procedures: [{ id: "prc-1", label: "Appendectomy", status: "known", detail: "2016, LUTH" }],
  familyHistory: [
    { id: "fam-1", label: "Hypertension (father)", status: "known" },
    { id: "fam-2", label: "Diabetes (mother)", status: "known" },
  ],
};

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();

export const DEMO_MEASUREMENTS: Measurement[] = [
  {
    id: "m1",
    type: "blood_pressure",
    value: 128,
    value2: 84,
    unit: "mmHg",
    recordedAt: daysAgo(1),
    source: "device",
  },
  {
    id: "m2",
    type: "blood_pressure",
    value: 134,
    value2: 88,
    unit: "mmHg",
    recordedAt: daysAgo(4),
    source: "device",
  },
  {
    id: "m3",
    type: "blood_pressure",
    value: 131,
    value2: 86,
    unit: "mmHg",
    recordedAt: daysAgo(8),
    source: "device",
  },
  {
    id: "m4",
    type: "blood_pressure",
    value: 139,
    value2: 91,
    unit: "mmHg",
    recordedAt: daysAgo(13),
    source: "manual",
  },
  {
    id: "m5",
    type: "blood_pressure",
    value: 126,
    value2: 82,
    unit: "mmHg",
    recordedAt: daysAgo(18),
    source: "device",
  },
  {
    id: "m6",
    type: "heart_rate",
    value: 74,
    unit: "bpm",
    recordedAt: daysAgo(1),
    source: "device",
  },
  {
    id: "m7",
    type: "heart_rate",
    value: 81,
    unit: "bpm",
    recordedAt: daysAgo(4),
    source: "device",
  },
  {
    id: "m8",
    type: "heart_rate",
    value: 78,
    unit: "bpm",
    recordedAt: daysAgo(8),
    source: "device",
  },
  { id: "m9", type: "weight", value: 78.4, unit: "kg", recordedAt: daysAgo(2), source: "manual" },
  { id: "m10", type: "weight", value: 78.9, unit: "kg", recordedAt: daysAgo(9), source: "manual" },
  { id: "m11", type: "weight", value: 79.6, unit: "kg", recordedAt: daysAgo(16), source: "manual" },
  { id: "m12", type: "weight", value: 80.2, unit: "kg", recordedAt: daysAgo(23), source: "manual" },
  { id: "m13", type: "height", value: 165, unit: "cm", recordedAt: daysAgo(23), source: "manual" },
  { id: "m14", type: "spo2", value: 98, unit: "%", recordedAt: daysAgo(2), source: "device" },
  { id: "m15", type: "spo2", value: 97, unit: "%", recordedAt: daysAgo(6), source: "device" },
  {
    id: "m16",
    type: "temperature",
    value: 36.8,
    unit: "°C",
    recordedAt: daysAgo(2),
    source: "manual",
  },
  {
    id: "m17",
    type: "body_fat",
    value: 33.1,
    unit: "%",
    recordedAt: daysAgo(9),
    source: "estimate",
  },
  {
    id: "m18",
    type: "muscle_mass",
    value: 24.6,
    unit: "kg",
    recordedAt: daysAgo(9),
    source: "estimate",
  },
];

export const DEMO_APPOINTMENTS: Appointment[] = [
  {
    id: "apt-1",
    facilityId: "fac-002",
    facilityName: "Greenleaf Family Clinic",
    reason: "Blood pressure review",
    preferredDate: daysAgo(-3).slice(0, 10),
    preferredTime: "10:30 AM",
    status: "confirmed",
    createdAt: daysAgo(5),
    idempotencyKey: "demo-key-1",
    note: "Bring home BP readings.",
  },
  {
    id: "apt-2",
    facilityId: "fac-001",
    facilityName: "Lagoonview Specialist Hospital",
    reason: "Cardiology consultation (referral)",
    preferredDate: daysAgo(-9).slice(0, 10),
    preferredTime: "2:00 PM",
    status: "awaiting_confirmation",
    createdAt: daysAgo(2),
    idempotencyKey: "demo-key-2",
  },
  {
    id: "apt-3",
    facilityId: "fac-006",
    facilityName: "Gbagada Diagnostic Partners",
    reason: "Lipid profile test",
    preferredDate: daysAgo(-16).slice(0, 10),
    preferredTime: "9:00 AM",
    status: "requested",
    createdAt: daysAgo(1),
    idempotencyKey: "demo-key-3",
  },
  {
    id: "apt-4",
    facilityId: "fac-002",
    facilityName: "Greenleaf Family Clinic",
    reason: "Malaria test and consultation",
    preferredDate: daysAgo(21).slice(0, 10),
    preferredTime: "11:00 AM",
    status: "completed",
    createdAt: daysAgo(24),
    idempotencyKey: "demo-key-4",
  },
];

export const DEMO_RECORDS: HealthRecordRef[] = [
  {
    id: "rec-1",
    kind: "lab_result",
    title: "Full Blood Count",
    facilityName: "Gbagada Diagnostic Partners (demo)",
    date: daysAgo(14),
    summary: "Haemoglobin 12.4 g/dL — within range. White cells slightly elevated.",
  },
  {
    id: "rec-2",
    kind: "lab_result",
    title: "Lipid Profile",
    facilityName: "Gbagada Diagnostic Partners (demo)",
    date: daysAgo(40),
    summary: "LDL 3.9 mmol/L — mildly raised. Discuss at next review.",
  },
  {
    id: "rec-3",
    kind: "prescription",
    title: "Amlodipine 5mg — 30 days",
    facilityName: "Greenleaf Family Clinic (demo)",
    date: daysAgo(35),
    summary: "Take one tablet daily, mornings. Refill due next week.",
  },
  {
    id: "rec-4",
    kind: "imaging",
    title: "Chest X-ray",
    facilityName: "Lagoonview Specialist Hospital (demo)",
    date: daysAgo(120),
    summary: "No acute findings. Report available as demo document.",
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Greenleaf Family Clinic confirmed your visit",
    body: "Blood pressure review — open Appointments for details.",
    time: "2 hours ago",
    read: false,
    kind: "appointment",
  },
  {
    id: "n2",
    title: "Lab results added",
    body: "Full Blood Count results are now in your records.",
    time: "Yesterday",
    read: false,
    kind: "record",
  },
  {
    id: "n3",
    title: "Data synced",
    body: "Your latest measurements were saved securely.",
    time: "3 days ago",
    read: true,
    kind: "sync",
  },
];

export const DEMO_CONSENTS: ConsentRecord = {
  shareSummaryWithFacility: false,
  shareMeasurementsWithFacility: false,
  allowServiceMessages: true,
  allowResearchUse: false,
  updatedAt: null,
};

/**
 * Symptom catalogue for the guided assessment (mock triage scenarios).
 * Red-flag answers route to the emergency guidance screen BEFORE any facility
 * recommendation. Real deployment must use clinically governed triage rules
 * with qualified clinical oversight — not an unconstrained AI model.
 */
export interface SymptomCategory {
  id: string;
  label: string;
  emoji: string;
  followUps: { id: string; question: string; chips: string[] }[];
  specialty: string;
  requiredDiagnostics: string[];
  requiredEquipment: string[];
  requiredServices: string[];
  redFlags: string[];
}

export const SYMPTOM_CATEGORIES: SymptomCategory[] = [
  {
    id: "chest",
    label: "Chest & breathing",
    emoji: "🫀",
    followUps: [
      {
        id: "type",
        question: "Which of these best describes it?",
        chips: ["Pressure or tightness", "Sharp pain", "Breathlessness", "Palpitations"],
      },
    ],
    specialty: "Cardiology",
    requiredDiagnostics: ["ECG"],
    requiredEquipment: ["12-lead ECG"],
    requiredServices: ["Cardiac Consultation"],
    redFlags: [
      "Crushing chest pain spreading to arm or jaw",
      "Chest pain with sweating, nausea or fainting",
      "Severe difficulty breathing",
    ],
  },
  {
    id: "fever",
    label: "Fever & infection",
    emoji: "🌡️",
    followUps: [
      {
        id: "pattern",
        question: "How has the fever behaved?",
        chips: ["Constant", "Comes and goes", "Worse at night"],
      },
      {
        id: "extra",
        question: "Any of these too?",
        chips: ["Headache", "Body weakness", "Vomiting", "None of these"],
      },
    ],
    specialty: "General Practice",
    requiredDiagnostics: ["Malaria Test (RDT)", "Full Blood Count"],
    requiredEquipment: [],
    requiredServices: ["General Consultation"],
    redFlags: [
      "Fever above 39.5°C with confusion or neck stiffness",
      "Fever in a baby under 3 months",
    ],
  },
  {
    id: "bones",
    label: "Bones, joints & injury",
    emoji: "🦴",
    followUps: [
      {
        id: "cause",
        question: "What brought it on?",
        chips: ["Injury or fall", "Gradual onset", "After exercise"],
      },
      {
        id: "mobility",
        question: "Can you move the area normally?",
        chips: ["Yes, painful", "Limited", "Not at all"],
      },
    ],
    specialty: "Orthopaedics",
    requiredDiagnostics: ["X-ray"],
    requiredEquipment: ["Digital X-ray"],
    requiredServices: ["Orthopaedic Consultation"],
    redFlags: ["Visible deformity after injury", "Cannot bear any weight after a fall"],
  },
  {
    id: "baby",
    label: "Women's & family health",
    emoji: "🤰",
    followUps: [
      {
        id: "topic",
        question: "What do you need?",
        chips: ["Antenatal check", "Paediatric visit", "Screening", "Fertility"],
      },
    ],
    specialty: "Obstetrics & Gynaecology",
    requiredDiagnostics: ["Obstetric Ultrasound"],
    requiredEquipment: ["2D/3D Ultrasound"],
    requiredServices: ["Antenatal Care"],
    redFlags: ["Bleeding during pregnancy", "Reduced foetal movement"],
  },
  {
    id: "sugar",
    label: "Diabetes & endocrine",
    emoji: "🩸",
    followUps: [
      {
        id: "known",
        question: "Is this about a known condition?",
        chips: ["Diabetes", "Thyroid", "Not diagnosed yet"],
      },
      {
        id: "sugar",
        question: "Any recent readings?",
        chips: ["Above 250 mg/dL", "Normal", "I don't measure"],
      },
    ],
    specialty: "Endocrinology",
    requiredDiagnostics: ["HbA1c", "Blood Glucose"],
    requiredEquipment: ["Continuous Glucose Monitor Reader"],
    requiredServices: ["Diabetes Management"],
    redFlags: ["Blood sugar above 400 mg/dL", "Vomiting with very high sugar readings"],
  },
  {
    id: "head",
    label: "Head & nerves",
    emoji: "🧠",
    followUps: [
      {
        id: "kind",
        question: "What kind?",
        chips: ["Throbbing headache", "Dizziness", "Tingling or numbness", "Seizure"],
      },
    ],
    specialty: "Neurology",
    requiredDiagnostics: ["EEG", "MRI Scan"],
    requiredEquipment: ["EEG Machine"],
    requiredServices: ["Neurology Consultation"],
    redFlags: [
      "Sudden worst-ever headache",
      "Face drooping, arm weakness or slurred speech",
      "Seizure for the first time",
    ],
  },
];
