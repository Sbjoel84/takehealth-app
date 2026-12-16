import { useSyncExternalStore } from "react";
import { AppState } from "react-native";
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
  Session,
  HealthRecordRef,
  Measurement,
  MeasurementType,
  MedicalItem,
  MedicalProfile,
  NotificationItem,
  Profile,
  SummaryShare,
} from "@/data/types";
import {
  ApiError,
  api,
  token,
  type NewAccount,
  type OutboxItem,
  type RegistrationStatus,
} from "@/lib/api";
import { loadSavedCatalog } from "@/lib/catalog";
import { clearOpenedFiles } from "@/lib/files";
import { formatTime } from "@/lib/format";
import { appointmentItem, assessmentItem, mergeRemote, profileItem } from "@/lib/remote";

export type { MedicalProfile };

/**
 * TakeHealth app store.
 *
 * Every change is saved on the phone first, so the app works offline. For real
 * accounts it also goes into an outbox, which is sent to the TakeHealth server
 * for the team to review; the server's copy and decisions then come back.
 *
 * Guest mode shows fictional data and never sends anything.
 */

const PREFIX = "takehealth:v1:";
const ONBOARDED_KEY = `${PREFIX}onboarded`;
const SESSION_KEY = `${PREFIX}session`;
const dataKey = (account: string) => `${PREFIX}data:${account}`;
const GUEST = "guest";

export interface SyncState {
  lastSyncedAt: string | null;
  /** Why the last attempt to reach the server failed, if it did. */
  problem: "unreachable" | "rejected" | null;
}

export interface AccountData {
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
  /** Changes not yet on the server, oldest first. */
  outbox: OutboxItem[];
  registration: RegistrationStatus | null;
  /** Messages from the team not opened yet. */
  unreadMessages: number;
  sync: SyncState;
}

export interface StoreState extends AccountData {
  hydrated: boolean;
  onboarded: boolean;
  session: Session | null;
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
  outbox: [],
  registration: null,
  unreadMessages: 0,
  sync: { lastSyncedAt: null, problem: null },
});

const emptyData = (fullName: string, email: string, phone = ""): AccountData => ({
  profile: {
    fullName,
    email,
    phone,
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
  outbox: [],
  registration: null,
  unreadMessages: 0,
  sync: { lastSyncedAt: null, problem: null },
});

let state: StoreState = { hydrated: false, onboarded: false, session: null, ...demoData() };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const accountOf = (session: Session | null) =>
  session?.mode === "account" ? `account:${session.email}` : GUEST;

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

/* ---------------- synchronisation ---------------- */

const RETRY_MS = 30_000;
const BATCH = 50;

let online = true;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;

const isAccount = () => state.session?.mode === "account";
const setSync = (sync: Partial<SyncState>) => {
  state = { ...state, sync: { ...state.sync, ...sync } };
};

/** Sends one batch. If the server can't read it, finds which items are at fault. */
async function send(auth: string, items: OutboxItem[]): Promise<void> {
  const account = accountOf(state.session);
  let refused = false;
  try {
    await api.send(auth, items);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 400) throw e;
    if (items.length > 1) {
      for (const item of items) await send(auth, [item]);
      return;
    }
    refused = true;
  }
  // Someone else may have signed in, or the item may have changed, while this was on its way.
  if (accountOf(state.session) !== account) return;
  state = {
    ...state,
    outbox: refused
      ? state.outbox.map((i) => (items.includes(i) ? { ...i, refused: true } : i))
      : state.outbox.filter((i) => !items.includes(i)),
  };
  persist();
}

async function runSync(): Promise<void> {
  const auth = await token.get();
  const account = accountOf(state.session);
  const current = () => isAccount() && accountOf(state.session) === account;
  if (!current()) return;
  try {
    if (!auth) throw new ApiError("Signed out", 401);
    for (;;) {
      const next = state.outbox.filter((i) => !i.refused).slice(0, BATCH);
      if (!next.length) break;
      await send(auth, next);
      if (!current()) return;
    }
    const remote = await api.state(auth);
    if (!current()) return;
    state = { ...state, ...mergeRemote(state, remote) };
    setSync({ lastSyncedAt: new Date().toISOString(), problem: null });
  } catch (e) {
    if (!current()) return;
    const status = e instanceof ApiError ? e.status : 0;
    if (status === 401) {
      // The session ended. Unsent changes stay on the phone for the next sign-in.
      closeSession();
      return;
    }
    setSync({ problem: status === 403 ? "rejected" : "unreachable" });
    if (status !== 403) retryTimer = setTimeout(() => void syncNow(), RETRY_MS);
  }
  persist();
  emit();
}

/** Sends what is waiting and fetches the team's updates. Safe to call at any time. */
export function syncNow(): Promise<void> {
  if (!isAccount() || !online) return Promise.resolve();
  clearTimeout(retryTimer);
  running ??= runSync().finally(() => {
    running = null;
    // Something was recorded while the last round was finishing.
    if (isAccount() && !state.sync.problem && state.outbox.some((i) => !i.refused)) void syncNow();
  });
  return running;
}

/** Records a change on the phone and, for real accounts, queues it for the server. */
function update(changes: Partial<AccountData>, toItem?: (data: AccountData) => OutboxItem) {
  state = { ...state, ...changes };
  if (isAccount()) {
    if (toItem) {
      const item = toItem(state);
      state = {
        ...state,
        outbox: [...state.outbox.filter((i) => i.kind !== item.kind || i.ref !== item.ref), item],
      };
    }
  } else {
    setSync({ lastSyncedAt: new Date().toISOString() });
  }
  persist();
  emit();
  if (toItem) void syncNow();
}

function openSession(session: Session, data: AccountData) {
  clearTimeout(retryTimer);
  state = { ...state, ...data, session };
  void enqueue(() => AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)));
  persist();
  emit();
}

function closeSession() {
  clearTimeout(retryTimer);
  const key = dataKey(accountOf(state.session));
  // The server has everything, so leave no health data behind on the phone.
  const erase = isAccount() && state.outbox.length === 0;
  if (!erase) persist();
  state = { ...state, ...demoData(), session: null };
  void enqueue(() => AsyncStorage.multiRemove(erase ? [key, SESSION_KEY] : [SESSION_KEY]));
  clearOpenedFiles();
  void token.clear();
  emit();
}

/* ---------------- startup ---------------- */

/** Earlier versions had a demo login and accounts that lived only on the phone. Both now sign up. */
const knownMode = (s: Session | null) => (s && ["guest", "account"].includes(s.mode) ? s : null);

let started: Promise<void> | undefined;

/** Loads saved data once. The splash screen stays up until this resolves. */
export function hydrateStore(): Promise<void> {
  started ??= (async () => {
    const [onboarded, savedSession] = await Promise.all([
      AsyncStorage.getItem(ONBOARDED_KEY).catch(() => null),
      readJSON<Session>(SESSION_KEY),
      loadSavedCatalog(),
    ]);
    const saved = await readJSON<AccountData>(dataKey(accountOf(savedSession)));
    // Without its data, an account would fall back to the sample patient, so sign out instead.
    const session =
      savedSession && accountOf(savedSession) !== GUEST && !saved ? null : knownMode(savedSession);
    state = {
      ...state,
      ...(session ? saved : null),
      session,
      onboarded: onboarded === "1",
      hydrated: true,
    };
    emit();
    NetInfo.addEventListener((net) => {
      online = net.isConnected !== false;
      void syncNow();
    });
    AppState.addEventListener("change", (s) => {
      if (s === "active") void syncNow();
    });
    void syncNow();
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

const onlyIn = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const normalizeEmail = (email: string) => email.trim().toLowerCase();

function changeAppointment(id: string, changes: Partial<Appointment>) {
  const current = state.appointments.find((a) => a.id === id);
  if (!current || current.byTeam) return;
  const next = { ...current, ...changes };
  update({ appointments: state.appointments.map((a) => (a.id === id ? next : a)) }, () =>
    appointmentItem(next),
  );
}

export const store = {
  getState,

  completeOnboarding() {
    state = { ...state, onboarded: true };
    void enqueue(() => AsyncStorage.setItem(ONBOARDED_KEY, "1"));
    emit();
  },

  /** Opens the fictional sample data, to look around without an account. */
  async enterGuest() {
    await writes;
    const saved = await readJSON<AccountData>(dataKey(GUEST));
    openSession({ mode: "guest", displayName: "Guest", email: "" }, { ...demoData(), ...saved });
  },

  /** Creates a real account on the TakeHealth server. Throws an ApiError when it can't. */
  async signUp(account: NewAccount) {
    const fullName = account.fullName.trim();
    const phone = account.phone.trim();
    const email = normalizeEmail(account.email);
    const created = await api.register({ ...account, fullName, phone, email });
    await token.set(created.token);
    openSession(
      { mode: "account", displayName: fullName, email },
      { ...emptyData(fullName, email, phone), registration: "PENDING" },
    );
    void syncNow();
  },

  /** Signs in and brings back this person's data. Throws an ApiError when it can't. */
  async signIn(rawEmail: string, password: string) {
    const { token: auth, user } = await api.signIn(normalizeEmail(rawEmail), password);
    const remote = await api.state(auth);
    const email = normalizeEmail(user.email);
    await writes;
    // Present only if changes were still waiting to be sent at the last sign-out.
    const saved = await readJSON<AccountData>(dataKey(`account:${email}`));
    await token.set(auth);
    const local = {
      ...emptyData(user.name, email, remote.registration?.phone),
      ...saved,
    };
    openSession(
      { mode: "account", displayName: user.name, email },
      {
        ...mergeRemote(local, remote),
        sync: { lastSyncedAt: new Date().toISOString(), problem: null },
      },
    );
    void syncNow();
  },

  async signOut() {
    if (isAccount()) {
      // Give unsent changes a moment to go, without trapping anyone who is offline.
      await Promise.race([syncNow(), onlyIn(5000)]);
      const auth = await token.get();
      if (auth) void api.signOut(auth).catch(() => {});
    }
    if (state.session) closeSession();
  },

  /** Puts the sample data back to how it started and signs out. */
  resetSample() {
    const key = dataKey(GUEST);
    state = { ...state, ...demoData(), session: null };
    void enqueue(() => AsyncStorage.multiRemove([key, SESSION_KEY]));
    emit();
  },

  /**
   * Asks TakeHealth to delete this account, then erases the phone's copy and signs out.
   * Throws an ApiError, changing nothing, when the request can't be sent.
   */
  async requestDeletion() {
    const auth = await token.get();
    if (!auth) throw new ApiError("Sign in again, then retry.", 401);
    await api.send(auth, [
      { kind: "DELETION_REQUEST", ref: "account", capturedAt: new Date().toISOString(), data: {} },
    ]);
    void api.signOut(auth).catch(() => {});
    state = { ...state, outbox: [] };
    closeSession();
  },

  updateProfile(profile: Partial<Profile>) {
    update({ profile: { ...state.profile, ...profile } }, profileItem);
    const { session } = state;
    if (session && session.mode !== "guest" && profile.fullName) {
      const next = { ...session, displayName: profile.fullName };
      state = { ...state, session: next };
      void enqueue(() => AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next)));
      emit();
    }
  },

  addMedicalItem(section: keyof MedicalProfile, item: Omit<MedicalItem, "id">) {
    update(
      {
        medical: {
          ...state.medical,
          [section]: [...state.medical[section], { ...item, id: uid("med") }],
        },
      },
      profileItem,
    );
  },
  removeMedicalItem(section: keyof MedicalProfile, id: string) {
    update(
      {
        medical: {
          ...state.medical,
          [section]: state.medical[section].filter((i) => i.id !== id),
        },
      },
      profileItem,
    );
  },

  addMeasurement(m: Omit<Measurement, "id" | "recordedAt">) {
    const reading: Measurement = { ...m, id: uid("m"), recordedAt: new Date().toISOString() };
    update({ measurements: [reading, ...state.measurements] }, () => ({
      kind: "READING",
      ref: reading.id,
      capturedAt: reading.recordedAt,
      data: reading,
    }));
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
    update({ appointments: [appointment, ...state.appointments] }, () =>
      appointmentItem(appointment),
    );
    return appointment;
  },
  cancelAppointment(id: string) {
    changeAppointment(id, { status: "cancelled" });
  },
  rescheduleAppointment(id: string, preferredDate: string, preferredTime: string) {
    changeAppointment(id, {
      preferredDate,
      preferredTime,
      status: isAccount() ? "awaiting_confirmation" : "rescheduled",
    });
  },

  toggleSavedFacility(id: string) {
    const saved = state.savedFacilities;
    update(
      { savedFacilities: saved.includes(id) ? saved.filter((f) => f !== id) : [...saved, id] },
      profileItem,
    );
  },

  saveAssessment(assessment: AssessmentResult) {
    update({ assessment }, () => assessmentItem(assessment));
  },

  updateConsents(consents: Partial<ConsentRecord>) {
    update(
      { consents: { ...state.consents, ...consents, updatedAt: new Date().toISOString() } },
      profileItem,
    );
  },

  recordShare(
    facility: { id: string; name: string },
    sections: { title: string; lines: string[] }[],
    notes: string,
  ) {
    const share: SummaryShare = {
      id: uid("share"),
      facilityId: facility.id,
      sections: sections.map((s) => s.title),
      sharedAt: new Date().toISOString(),
    };
    update({ shares: [share, ...state.shares] }, () => ({
      kind: "SUMMARY_SHARE",
      ref: share.id,
      capturedAt: share.sharedAt,
      data: {
        ...share,
        facilityName: facility.name,
        sections: sections.map(({ title, lines }) => ({ title, lines })),
        notes: notes.trim(),
      },
    }));
  },

  messagesRead() {
    if (state.unreadMessages) update({ unreadMessages: 0 });
  },
  markNotificationsRead() {
    update({ notifications: state.notifications.map((n) => ({ ...n, read: true })) });
  },
};

/* ---------------- derived values ---------------- */

/** True in guest mode, whose data is fictional. */
export const isSample = (s: Pick<StoreState, "session">) => s.session?.mode !== "account";

/** One line on where this person's information stands. */
export function syncText(s: StoreState): string {
  if (isSample(s)) return "Sample data, kept on this device";
  if (s.sync.problem === "rejected") return "Not being sent to TakeHealth";
  if (s.outbox.some((i) => !i.refused))
    return s.sync.problem ? "Saved here. We'll send it when we can" : "Sending your changes…";
  if (s.outbox.length) return "Some changes couldn't be sent";
  return s.sync.lastSyncedAt
    ? `Up to date at ${formatTime(s.sync.lastSyncedAt)}`
    : "Connecting to TakeHealth…";
}

/* ---------------- readings and visits ---------------- */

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
