import { useCallback, useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import { router } from "expo-router";
import { toast } from "@/components/toast";
import { ApiError, request, token } from "@/lib/api";
import { formatClock, formatDayMonth, formatNgn } from "@/lib/format";

/**
 * Verified facilities, bookings, plans, payments and insurance. These live on
 * the server, the same records the website shows, so nothing is kept on the phone.
 * Amounts are in kobo.
 */

export interface Service {
  id: string;
  name: string;
  description: string | null;
  priceKobo: number | null;
  durationMinutes: number | null;
}
export interface LiveFacility {
  id: string;
  name: string;
  category: { code: string; name: string } | null;
  type: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  lat: number | null;
  lng: number | null;
  hours: { day: number; open: string; close: string }[];
  openNow: boolean;
  services: Service[];
  insurers: { id: string; name: string }[];
  distanceKm?: number | null;
}
export interface LiveProfile extends LiveFacility {
  branches: { id: string; name: string; city: string | null }[];
  payment: { direct: boolean; platform: boolean };
}
export interface DirectoryMeta {
  categories: { code: string; name: string }[];
  /** Where the TakeHealth website is, for things done there. */
  website: string;
}
export interface Paged<T> {
  data: T[];
  meta: { page: number; total: number; totalPages: number };
}
export interface Booking {
  id: string;
  scheduledAt: string;
  status: string;
  cancelReason: string | null;
  paymentMethod: "DIRECT" | "PLATFORM" | null;
  paymentStatus: string | null;
  /** A receipt has been sent and TakeHealth is checking it. */
  checkingPayment?: boolean;
  priceKobo: number | null;
  facility: { id: string; name: string } | null;
  facilityService: { id: string; name: string } | null;
}
export interface Payment {
  reference: string;
  description: string;
  method: "PLATFORM" | "DIRECT" | "FREE";
  seller: { name: string } | null;
  amountKobo: number;
  refundedKobo: number;
  status: string;
  checkoutUrl: string | null;
  byTransfer?: boolean;
  /** Where to send the money, until a bank transfer is confirmed. */
  transfer?: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    proofSentAt: string | null;
    declinedBecause: string | null;
  } | null;
  receiptNumber: string | null;
  paidAt: string | null;
  createdAt: string;
}
export type Cycle = "MONTHLY" | "QUARTERLY" | "ANNUAL";
export interface Plan {
  id: string;
  name: string;
  description: string | null;
  rank: number;
  entitlements: { key: string; label: string; limit: number | null }[];
  prices: { cycle: Cycle; amountKobo: number }[];
}
export interface Subscription {
  status: string;
  cycle: Cycle;
  plan: Plan;
  currentPeriodEnd: string;
  graceEndsAt: string;
  nextPlan: { name: string } | null;
  cancelAtPeriodEnd: boolean;
}
export interface Quote {
  kind: "NEW" | "RENEWAL" | "UPGRADE" | "CHANGE_AT_RENEWAL" | "KEEP";
  creditKobo: number;
  discountKobo: number;
  totalKobo: number;
  startsAt: string;
  endsAt: string;
}
export interface Insurer {
  id: string;
  name: string;
  plans: { id: string; name: string }[];
}
export interface MyInsurance {
  id: string;
  memberNumber: string;
  holderName: string;
  validUntil: string | null;
  status: string;
  reviewNote: string | null;
  partner: { id: string; name: string };
  plan: { id: string; name: string } | null;
  eligibility: { id: string; service: string; status: string; facility: { name: string } }[];
  claims: {
    id: string;
    reference: string;
    status: string;
    amountKobo: number;
    approvedKobo: number | null;
  }[];
}

/* ---------------- requests ---------------- */

const call = async <T>(path: string, init: Parameters<typeof request>[1] = {}) =>
  request<T>(path, { ...init, auth: await token.get() });

export const market = {
  get: <T>(path: string) => call<T>(path),
  post: <T = unknown>(path: string, body: object = {}) => call<T>(path, { body }),
  put: <T = unknown>(path: string, body: object) => call<T>(path, { method: "PUT", body }),
  remove: (path: string) => call(path, { method: "DELETE" }),
};

export const query = (values: Record<string, string | number | boolean | null>) =>
  "?" +
  Object.entries(values)
    .filter(([, v]) => v !== "" && v != null && v !== false)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");

export const problemText = (e: unknown) =>
  e instanceof ApiError ? e.message : "That didn't work. Please try again.";

/** Loads a path, and again on request. Null waits: nothing is fetched. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const latest = useRef<object | null>(null);

  const reload = useCallback(async () => {
    const mine = {};
    latest.current = mine;
    if (path === null) return;
    setLoading(true);
    setProblem(null);
    try {
      const result = await market.get<T>(path);
      // A slower answer to an earlier search must not replace this one.
      if (latest.current === mine) setData(result);
    } catch (e) {
      if (latest.current === mine) setProblem(problemText(e));
    } finally {
      if (latest.current === mine) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    void reload();
    return () => {
      latest.current = null;
    };
  }, [reload]);

  return { data, problem, loading, reload };
}

/** Runs something that changes data, one at a time, and says if it failed. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast(problemText(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** Shows the bank details, or opens the payment page in the browser. False when there is nothing to pay. */
export async function openCheckout(payment: Payment | null): Promise<boolean> {
  if (payment?.transfer) {
    router.push({ pathname: "/payment/[reference]", params: { reference: payment.reference } });
    return true;
  }
  if (payment?.status !== "PENDING" || !payment.checkoutUrl) return false;
  router.push({ pathname: "/payment/[reference]", params: { reference: payment.reference } });
  await Linking.openURL(payment.checkoutUrl).catch(() => toast("Couldn't open the payment page"));
  return true;
}

/* ---------------- showing values ---------------- */

export const naira = (kobo: number | null) =>
  kobo == null
    ? "Price on request"
    : kobo % 100
      ? `${formatNgn(Math.floor(kobo / 100))}.${String(kobo % 100).padStart(2, "0")}`
      : formatNgn(kobo / 100);

/** Visits happen in Nigeria (UTC+1 all year), so show that time wherever the phone is. */
const lagos = (iso: string) => {
  const d = new Date(Date.parse(iso) + 3_600_000);
  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
  );
};
export const clockText = (iso: string) => formatClock(lagos(iso));
export const dayText = (iso: string) => {
  const d = lagos(iso);
  return `${formatDayMonth(d.toISOString())} ${d.getFullYear()}`;
};
export const whenText = (iso: string) => `${dayText(iso)}, ${clockText(iso)}`;

const LABELS: Record<string, string> = {
  SUCCESS: "Paid",
  GRACE: "Payment due",
  NO_SHOW: "Missed",
  UNVERIFIED: "Waiting for the insurer",
  MISMATCH: "Wrong amount",
};
export const statusText = (value: string) => {
  const text = value.replace(/_/g, " ").toLowerCase();
  return LABELS[value] ?? text.charAt(0).toUpperCase() + text.slice(1);
};
export const statusTone = (value: string) =>
  ["CONFIRMED", "SUCCESS", "ACTIVE", "VERIFIED", "ELIGIBLE", "PAID", "APPROVED"].includes(value)
    ? ("primary" as const)
    : ["PENDING", "RESCHEDULED", "GRACE", "UNVERIFIED", "SUBMITTED", "IN_REVIEW"].includes(value)
      ? ("amber" as const)
      : ("muted" as const);
export const CYCLES: { value: Cycle; label: string }[] = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "ANNUAL", label: "Yearly" },
];
