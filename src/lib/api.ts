import * as SecureStore from "expo-secure-store";
import type {
  Appointment,
  AssessmentResult,
  ConsentRecord,
  Measurement,
  MedicalProfile,
  Profile,
  SummaryShare,
} from "@/data/types";

/**
 * TakeHealth server, shared with the website. Set EXPO_PUBLIC_API_URL to use
 * another one, for example a server running on your computer.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "https://takehealth-wellness-team-backend.onrender.com"
).replace(/\/$/, "");

/** The hosted server sleeps when idle and can take about a minute to wake. */
const TIMEOUT_MS = 90_000;

export class ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

/* ---------------- session token ---------------- */

const TOKEN_KEY = "takehealth.session";

export const token = {
  get: () => SecureStore.getItemAsync(TOKEN_KEY).catch(() => null),
  set: (value: string) => SecureStore.setItemAsync(TOKEN_KEY, value),
  clear: () => SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {}),
};

/* ---------------- what is sent and received ---------------- */

interface Payloads {
  PROFILE: {
    profile: Profile;
    medical: MedicalProfile;
    consents: ConsentRecord;
    savedFacilities: string[];
  };
  ASSESSMENT: AssessmentResult & { questions: { question: string; answer: string }[] };
  READING: Measurement;
  APPOINTMENT_REQUEST: Pick<
    Appointment,
    | "id"
    | "facilityId"
    | "facilityName"
    | "reason"
    | "preferredDate"
    | "preferredTime"
    | "note"
    | "createdAt"
    | "idempotencyKey"
  > & { cancelled: boolean };
  SUMMARY_SHARE: Omit<SummaryShare, "sections"> & {
    facilityName: string;
    sections: { title: string; lines: string[] }[];
    notes: string;
  };
  DELETION_REQUEST: Record<string, never>;
}

/** Something recorded in the app, on its way to TakeHealth. */
export type OutboxItem = {
  [K in keyof Payloads]: {
    kind: K;
    ref: string;
    capturedAt: string;
    data: Payloads[K];
    /** The server would not accept it, so it is kept here and not sent again. */
    refused?: boolean;
  };
}[keyof Payloads];

export type RemoteSubmission = {
  [K in keyof Payloads]: {
    kind: K;
    ref: string;
    data: Payloads[K];
    message: string | null;
    visit?: {
      status: Appointment["status"];
      scheduledAt: string | null;
      providerName: string | null;
    };
  };
}[keyof Payloads];

export type RegistrationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface RemoteState {
  user: { id: string; name: string; email: string };
  registration: { status: RegistrationStatus; phone: string } | null;
  submissions: RemoteSubmission[];
  activity: { id: string; type: string; message: string; createdAt: string }[];
  // An older server leaves out everything below.
  /** What the website holds about this person, once their registration is approved. */
  record?: {
    profile: Pick<
      Profile,
      | "phone"
      | "dateOfBirth"
      | "gender"
      | "area"
      | "emergencyContactName"
      | "emergencyContactPhone"
    >;
    appointmentTimes: string;
    allergies: string[];
    history: string[];
  } | null;
  /** Visits the team arranged on the website. */
  visits?: {
    id: string;
    status: Appointment["status"];
    scheduledAt: string;
    providerName: string;
    serviceId: string | null;
    serviceTitle: string | null;
    cancelReason: string | null;
    createdAt: string;
  }[];
  unreadMessages?: number;
}

/* ---------------- requests ---------------- */

export async function request<T>(
  path: string,
  init: { method?: "PUT" | "DELETE"; body?: unknown; auth?: string | null } = {},
) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let response: Response;
  let body: { message?: string; code?: string } | null;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: {
        Accept: "application/json",
        // The server only signs in callers it recognises, and an app sends no origin by itself.
        Origin: "takehealth://",
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(init.auth ? { Authorization: `Bearer ${init.auth}` } : {}),
      },
      // The token in the header is the only credential; never mix in stored cookies.
      credentials: "omit",
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: abort.signal,
    });
    body = await response.json().catch(() => null);
  } catch {
    throw new ApiError("Can't reach TakeHealth. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new ApiError(
      // An older server without this feature, not a missing record.
      response.status === 404 && (!body?.message || body.message === "Route not found")
        ? "TakeHealth's server isn't ready for the app yet. Please try again later."
        : response.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : (body?.message ?? "Something went wrong on our side. Please try again."),
      response.status,
      body?.code,
    );
  }
  return body as T;
}

export interface NewAccount {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface SignedIn {
  token: string;
  user: { name: string; email: string };
}

export const api = {
  register: (account: NewAccount) =>
    request<SignedIn>("/api/app/register", { body: { ...account, consent: true } }),
  signIn: (email: string, password: string) =>
    request<SignedIn>("/api/auth/sign-in/email", { body: { email, password, rememberMe: true } }),
  signOut: (auth: string) => request("/api/auth/sign-out", { body: {}, auth }),
  state: (auth: string) => request<RemoteState>("/api/app/state", { auth }),
  send: (auth: string, items: OutboxItem[]) =>
    request("/api/app/sync", {
      auth,
      body: {
        items: items.map(({ kind, ref, capturedAt, data }) => ({ kind, ref, capturedAt, data })),
      },
    }),
};
