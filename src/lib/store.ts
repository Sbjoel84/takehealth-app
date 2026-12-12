import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import {
  DEMO_APPOINTMENTS,
  DEMO_CONSENTS,
  DEMO_MEASUREMENTS,
  DEMO_MEDICAL_PROFILE,
  DEMO_NOTIFICATIONS,
  DEMO_PROFILE,
  DEMO_RECORDS,
} from "@/data/mockData";
import type {
  Appointment,
  AssessmentResult,
  ConsentRecord,
  DemoSession,
  HealthRecordRef,
  Measurement,
  MeasurementType,
  MedicalItem,
  NotificationItem,
  Profile,
  SummaryShare,
} from "@/data/types";

/**
 * TakeHealth on-device store.
 *
 * A clearly labelled demonstration layer. Every action maps 1:1 to a future
 * authenticated API call; nothing here is, or claims to be, server storage.
 *
 * Each account has its own dataset, so someone who signs up starts empty and
 * never sees the fictional demo patient's medical details under their own name.
 */

const PREFIX = "takehealth:v1:";
const ONBOARDED_KEY = `${PREFIX}onboarded`;
const SESSION_KEY = `${PREFIX}session`;
const dataKey = (account: string) => `${PREFIX}data:${account}`;
const DEMO_ACCOUNT = "demo";

export interface MedicalProfile {
  allergies: MedicalItem[];
  medications: MedicalItem[];
  conditions: MedicalItem[];
  history: MedicalItem[];
  procedures: MedicalItem[];
  familyHistory: MedicalItem[];
}

export interface SyncState {
  lastSyncedAt: string | null;
  pendingSync: boolean;
}

interface AccountData {
  profile: Profile;
  medical: MedicalProfile;
  measurements: Measurement[];
  records: HealthRecordRef[];
  appointments: Appointment[];
  savedFacilities: string[];
  assessment: AssessmentResult | null;
  consents: ConsentRecord;
  notifications: NotificationItem[];
  shares: SummaryShare[];
  sync: SyncState;
}

export interface StoreState extends AccountData {
  hydrated: boolean;
  onboarded: boolean;
  session: DemoSession | null;
}

const demoData = (): AccountData => ({
  profile: DEMO_PROFILE,
  medical: DEMO_MEDICAL_PROFILE,
  measurements: DEMO_MEASUREMENTS,
  records: DEMO_RECORDS,
  appointments: DEMO_APPOINTMENTS,
  savedFacilities: ["fac-002", "fac-006"],
  assessment: null,
  consents: DEMO_CONSENTS,
  notifications: DEMO_NOTIFICATIONS,
  shares: [],
  sync: { lastSyncedAt: null, pendingSync: false },
});

const emptyData = (fullName: string, email: string): AccountData => ({
  profile: {
    fullName,
    email,
    phone: "",
    dateOfBirth: "",
    gender: "",
    area: "",
    preferredLanguage: "English",
    emergencyContactName: "",
    emergencyContactPhone: "",
    preferences: {
      facilityType: "no_preference",
      services: [],
      consultationMethod: "no_preference",
      accessibilityNeeds: "",
      appointmentTimes: "",
      budget: "",
      insurance: "",
    },
  },
  medical: {
    allergies: [],
    medications: [],
    conditions: [],
    history: [],
    procedures: [],
    familyHistory: [],
  },
  measurements: [],
  records: [],
  appointments: [],
  savedFacilities: [],
  assessment: null,
  consents: { ...DEMO_CONSENTS },
  notifications: [],
  shares: [],
  sync: { lastSyncedAt: null, pendingSync: false },
});

let state: StoreState = { hydrated: false, onboarded: false, session: null, ...demoData() };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const accountOf = (session: DemoSession | null) =>
  session?.mode === "local_account" ? session.email : DEMO_ACCOUNT;

/** Serialises writes so an older snapshot can never land after a newer one. */
let writes: Promise<unknown> = Promise.resolve();
function enqueue(job: () => Promise<unknown>) {
  writes = writes.then(job).catch(() => {
    // Storage full or unavailable — the app keeps working from memory.
  });
  return writes;
}

function persist() {
  const { hydrated, onboarded, session, ...data } = state;
  const key = dataKey(accountOf(session));
  const json = JSON.stringify(data);
  void enqueue(() => AsyncStorage.setItem(key, json));
}

async function readJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/* ---------------- simulated synchronisation ---------------- */

let online = true;
let syncTimer: ReturnType<typeof setTimeout> | undefined;

/** Changes are flagged pending, and the flag clears shortly after we are online. */
function scheduleSync() {
  clearTimeout(syncTimer);
  if (!online || !state.sync.pendingSync) return;
  syncTimer = setTimeout(() => {
    state = { ...state, sync: { lastSyncedAt: new Date().toISOString(), pendingSync: false } };
    persist();
    emit();
  }, 2000);
}

/** Records a user change: persists it and marks it as waiting to sync. */
function update(changes: Partial<AccountData>) {
  state = { ...state, ...changes, sync: { ...state.sync, pendingSync: true } };
  persist();
  emit();
  scheduleSync();
}

function openSession(session: DemoSession, data: AccountData) {
  clearTimeout(syncTimer);
  state = { ...state, ...data, session };
  void enqueue(() => AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)));
  persist();
  emit();
  scheduleSync();
}

/* ---------------- startup ---------------- */

let started: Promise<void> | undefined;

/** Loads saved data once. The splash screen stays up until this resolves. */
export function hydrateStore(): Promise<void> {
  started ??= (async () => {
    const [onboarded, savedSession] = await Promise.all([
      AsyncStorage.getItem(ONBOARDED_KEY).catch(() => null),
      readJSON<DemoSession>(SESSION_KEY),
    ]);
    const saved = await readJSON<AccountData>(dataKey(accountOf(savedSession)));
    // Without its data, an account would fall back to the demo patient, so sign out instead.
    const session = savedSession?.mode === "local_account" && !saved ? null : savedSession;
    state = { ...state, ...saved, session, onboarded: onboarded === "1", hydrated: true };
    emit();
    NetInfo.addEventListener((net) => {
      online = net.isConnected !== false;
      scheduleSync();
    });
  })();
  return started;
}

/* ---------------- React binding ---------------- */

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getState = () => state;

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/* ---------------- actions ---------------- */

const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const store = {
  getState,

  completeOnboarding() {
    state = { ...state, onboarded: true };
    void enqueue(() => AsyncStorage.setItem(ONBOARDED_KEY, "1"));
    emit();
  },

  /** Opens the fictional demo dataset, as the demo patient or as a guest. */
  async enterDemo(mode: "guest" | "demo_account") {
    await writes;
    const saved = await readJSON<AccountData>(dataKey(DEMO_ACCOUNT));
    openSession(
      mode === "guest"
        ? { mode, displayName: "Guest", email: "" }
        : { mode, displayName: DEMO_PROFILE.fullName, email: DEMO_PROFILE.email },
      { ...demoData(), ...saved },
    );
  },

  /** Creates an empty on-device account. Returns false when the email is taken. */
  async signUp(fullName: string, rawEmail: string): Promise<boolean> {
    const email = normalizeEmail(rawEmail);
    await writes;
    if (await readJSON(dataKey(email))) return false;
    openSession(
      { mode: "local_account", displayName: fullName.trim(), email },
      emptyData(fullName.trim(), email),
    );
    return true;
  },

  /** Reopens an on-device account. Returns false when there is none for the email. */
  async signIn(rawEmail: string): Promise<boolean> {
    const email = normalizeEmail(rawEmail);
    await writes;
    const saved = await readJSON<AccountData>(dataKey(email));
    if (!saved) return false;
    openSession(
      { mode: "local_account", displayName: saved.profile.fullName, email },
      { ...emptyData(saved.profile.fullName, email), ...saved },
    );
    return true;
  },

  signOut() {
    clearTimeout(syncTimer);
    persist();
    state = { ...state, session: null };
    void enqueue(() => AsyncStorage.removeItem(SESSION_KEY));
    emit();
  },

  /** Erases the open account's data from this device and signs out. */
  deleteAccountData() {
    clearTimeout(syncTimer);
    const key = dataKey(accountOf(state.session));
    state = { ...state, ...demoData(), session: null };
    void enqueue(() => AsyncStorage.multiRemove([key, SESSION_KEY]));
    emit();
  },

  updateProfile(profile: Partial<Profile>) {
    update({ profile: { ...state.profile, ...profile } });
    const { session } = state;
    if (session && session.mode !== "guest" && profile.fullName) {
      const next = { ...session, displayName: profile.fullName };
      state = { ...state, session: next };
      void enqueue(() => AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next)));
      emit();
    }
  },

  addMedicalItem(section: keyof MedicalProfile, item: Omit<MedicalItem, "id">) {
    update({
      medical: {
        ...state.medical,
        [section]: [...state.medical[section], { ...item, id: uid("med") }],
      },
    });
  },
  removeMedicalItem(section: keyof MedicalProfile, id: string) {
    update({
      medical: { ...state.medical, [section]: state.medical[section].filter((i) => i.id !== id) },
    });
  },

  addMeasurement(m: Omit<Measurement, "id" | "recordedAt">) {
    update({
      measurements: [
        { ...m, id: uid("m"), recordedAt: new Date().toISOString() },
        ...state.measurements,
      ],
    });
  },

  /** Duplicate-submission protection: an identical open request is a no-op. */
  requestAppointment(
    a: Omit<Appointment, "id" | "status" | "createdAt" | "idempotencyKey">,
  ): Appointment | null {
    const key = `${a.facilityId}|${a.reason.toLowerCase()}|${a.preferredDate}`;
    if (state.appointments.some((x) => x.idempotencyKey === key && x.status !== "cancelled"))
      return null;
    const appointment: Appointment = {
      ...a,
      id: uid("apt"),
      status: "requested",
      createdAt: new Date().toISOString(),
      idempotencyKey: key,
    };
    update({ appointments: [appointment, ...state.appointments] });
    return appointment;
  },
  cancelAppointment(id: string) {
    update({
      appointments: state.appointments.map((a) =>
        a.id === id ? { ...a, status: "cancelled" } : a,
      ),
    });
  },
  rescheduleAppointment(id: string, preferredDate: string, preferredTime: string) {
    update({
      appointments: state.appointments.map((a) =>
        a.id === id ? { ...a, preferredDate, preferredTime, status: "rescheduled" } : a,
      ),
    });
  },

  toggleSavedFacility(id: string) {
    const saved = state.savedFacilities;
    update({
      savedFacilities: saved.includes(id) ? saved.filter((f) => f !== id) : [...saved, id],
    });
  },

  saveAssessment(assessment: AssessmentResult) {
    update({ assessment });
  },

  updateConsents(consents: Partial<ConsentRecord>) {
    update({ consents: { ...state.consents, ...consents, updatedAt: new Date().toISOString() } });
  },

  recordShare(facilityId: string, sections: string[]) {
    update({
      shares: [
        { id: uid("share"), facilityId, sections, sharedAt: new Date().toISOString() },
        ...state.shares,
      ],
    });
  },

  markNotificationsRead() {
    update({ notifications: state.notifications.map((n) => ({ ...n, read: true })) });
  },
};

/* ---------------- derived values ---------------- */

/** BMI from the latest valid height and weight readings. */
export function computeBmi(measurements: Measurement[]) {
  const weight = measurements.find((m) => m.type === "weight");
  const height = measurements.find((m) => m.type === "height");
  if (!weight || !height || weight.value <= 0 || height.value <= 0) return null;
  const metres = height.value / 100;
  return {
    value: Math.round((weight.value / (metres * metres)) * 10) / 10,
    heightCm: height.value,
    weightKg: weight.value,
  };
}

/** Measurements are stored newest first, so the first of each type is the latest. */
export function latestMeasurements(measurements: Measurement[]) {
  const latest: Partial<Record<MeasurementType, Measurement>> = {};
  for (const m of measurements) latest[m.type] ??= m;
  return latest;
}

const CLOSED = ["completed", "cancelled"];
export function splitAppointments(appointments: Appointment[]) {
  return {
    upcoming: appointments
      .filter((a) => !CLOSED.includes(a.status))
      .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate)),
    past: appointments
      .filter((a) => CLOSED.includes(a.status))
      .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate)),
  };
}

/** Share of the profile that is filled in, 0–100. */
export function profileCompletion(profile: Profile, medical: MedicalProfile): number {
  const checks = [
    profile.fullName,
    profile.email,
    profile.phone,
    profile.dateOfBirth,
    profile.gender,
    profile.area,
    profile.emergencyContactPhone,
    medical.allergies.length,
    medical.conditions.length,
    medical.medications.length,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
