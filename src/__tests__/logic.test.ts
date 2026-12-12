import AsyncStorage from "@react-native-async-storage/async-storage";
import { SYMPTOM_CATEGORIES } from "@/data/mockData";
import { formatDate, formatNgn, isValidPastDate, upcomingDays } from "@/lib/format";
import { EMPTY_FILTERS, matchFacilities, needFromCategory, needFromFreeText } from "@/lib/matching";
import { parseReading } from "@/lib/measurements";
import { store, syncNow } from "@/lib/store";
import { buildSummary, summaryToText } from "@/lib/summary";
import { fakeServer } from "@/test-utils/fakeServer";

const category = (id: string) => SYMPTOM_CATEGORIES.find((c) => c.id === id)!;

describe("matching", () => {
  it.each(SYMPTOM_CATEGORIES.map((c) => [c.id, c]))(
    "ranks a relevant specialty first for %s",
    (_, c) => {
      const [best] = matchFacilities(needFromCategory(c, c.label));
      expect(best!.facility.specialties).toContain(c.specialty);
    },
  );

  it("keeps every score between 0 and 100", () => {
    for (const c of SYMPTOM_CATEGORIES) {
      for (const urgency of ["routine", "urgent"] as const) {
        for (const r of matchFacilities({ ...needFromCategory(c, c.label), urgency })) {
          expect(r.score).toBeGreaterThanOrEqual(0);
          expect(r.score).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it("does not mix unrelated categories into a free-text search", () => {
    const need = needFromFreeText("chest pain");
    expect(need.specialty).toBe("Cardiology");
    expect(need.requiredServices).toEqual(["Cardiac Consultation"]);
  });

  it("understands tests and services by name", () => {
    expect(needFromFreeText("malaria test").requiredDiagnostics).toContain("Malaria Test (RDT)");
    expect(needFromFreeText("antenatal").specialty).toBe("Obstetrics & Gynaecology");
  });

  it("treats an empty search as no requirement", () => {
    expect(needFromFreeText("  ").specialty).toBe("");
  });

  it("applies filters", () => {
    const need = needFromCategory(category("chest"), "Chest");
    const results = matchFacilities(need, {
      ...EMPTY_FILTERS,
      maxDistanceKm: 5,
      openNowOnly: true,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.facility.distanceKm! <= 5 && r.facility.openNow)).toBe(true);
  });

  it("moves confirmed-open facilities up when the need is urgent", () => {
    const need = needFromCategory(category("chest"), "Chest");
    const gap = (urgency: "routine" | "urgent") => {
      const score = (id: string) =>
        matchFacilities({ ...need, urgency }).find((r) => r.facility.id === id)!.score;
      return score("fac-001") - score("fac-003"); // open hospital vs closed clinic
    };
    expect(gap("urgent")).toBeGreaterThan(gap("routine"));
  });
});

describe("formatting and validation", () => {
  it("formats money and dates", () => {
    expect(formatNgn(35000)).toBe("₦35,000");
    expect(formatNgn(null)).toBe("Not supplied");
    expect(formatDate("2026-12-12")).toBe("12 Dec 2026");
  });

  it("builds consecutive days across a year end", () => {
    expect(upcomingDays(3, new Date(2026, 11, 30)).map((d) => d.key)).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
  });

  it("rejects impossible or future dates", () => {
    expect(isValidPastDate("1990-04-12")).toBe(true);
    expect(isValidPastDate("1990-02-31")).toBe(false);
    expect(isValidPastDate("2999-01-01")).toBe(false);
  });

  it("parses readings and rejects implausible ones", () => {
    expect(parseReading("temperature", "36,8")).toBe(36.8);
    expect(parseReading("blood_pressure", "1280")).toBeNull();
    expect(parseReading("weight", "")).toBeNull();
  });
});

describe("store", () => {
  const bola = {
    fullName: "Bola Ade",
    email: "Bola@Example.com",
    phone: "0803 000 0000",
    password: "longenough",
  };
  const weigh = (value: number) =>
    store.addMeasurement({ type: "weight", value, unit: "kg", source: "manual" });
  const sent = () => server.accounts.get("bola@example.com")!.items;
  let server: ReturnType<typeof fakeServer>;

  beforeEach(async () => {
    server = fakeServer();
    await store.signOut();
    store.resetSample();
    await AsyncStorage.clear();
  });
  afterEach(() => store.signOut());

  it("starts a new account without the demo patient's medical data", async () => {
    await store.signUp(bola);
    const s = store.getState();
    expect(s.session?.mode).toBe("account");
    expect(s.profile.fullName).toBe("Bola Ade");
    expect(s.medical.allergies).toEqual([]);
    expect(s.measurements).toEqual([]);
    expect(buildSummary(s)).toEqual([]);
  });

  it("sends what is recorded to TakeHealth and brings it back on sign-in", async () => {
    await store.signUp(bola);
    weigh(70);
    store.updateProfile({ area: "Yaba" });
    await syncNow();
    expect(
      sent()
        .map((i) => i.kind)
        .sort(),
    ).toEqual(["PROFILE", "READING"]);
    expect(store.getState().outbox).toEqual([]);

    await store.signOut();
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.includes("bola"))).toEqual([]);
    await store.signIn("BOLA@example.com ", "longenough");
    expect(store.getState().measurements.map((m) => m.value)).toEqual([70]);
    expect(store.getState().profile.area).toBe("Yaba");
  });

  it("keeps offline changes on the phone until they can be sent", async () => {
    await store.signUp(bola);
    await syncNow();
    server.online = false;
    weigh(71);
    await syncNow();
    expect(store.getState().sync.problem).toBe("unreachable");
    expect(store.getState().outbox).toHaveLength(1);

    await store.signOut();
    server.online = true;
    await store.signIn("bola@example.com", "longenough");
    expect(store.getState().measurements.map((m) => m.value)).toEqual([71]);
    await syncNow();
    expect(sent().map((i) => i.kind)).toEqual(["READING"]);
  });

  it("refuses a duplicate sign-up and a wrong password", async () => {
    await store.signUp(bola);
    await store.signOut();
    await expect(store.signUp(bola)).rejects.toThrow(/already exists/);
    await expect(store.signIn("bola@example.com", "wrong-one")).rejects.toThrow(/Invalid/);
    expect(store.getState().session).toBeNull();
  });

  it("never sends the fictional data of the guest and demo modes", async () => {
    await store.enterDemo("guest");
    weigh(70);
    await syncNow();
    await store.enterDemo("demo_account");
    store.updateProfile({ area: "Yaba" });
    await syncNow();
    expect(server.calls).toEqual([]);
  });

  it("never stores the password", async () => {
    await store.signUp(bola);
    const keys = await AsyncStorage.getAllKeys();
    const values = await Promise.all(keys.map((k) => AsyncStorage.getItem(k)));
    expect(values.join()).not.toMatch(/password|longenough/i);
  });

  it("asks for deletion and clears the phone, but only once the request is sent", async () => {
    await store.signUp(bola);
    await syncNow();
    server.online = false;
    await expect(store.requestDeletion()).rejects.toThrow(/Can't reach/);
    expect(store.getState().session).not.toBeNull();
    server.online = true;
    await store.requestDeletion();
    expect(sent().map((i) => i.kind)).toContain("DELETION_REQUEST");
    expect(store.getState().session).toBeNull();
  });

  it("blocks duplicate requests but allows rebooking after cancelling", async () => {
    await store.enterDemo("guest");
    const request = {
      facilityId: "fac-002",
      facilityName: "Greenleaf Family Clinic",
      reason: "Check-up",
      preferredDate: "2030-01-01",
      preferredTime: "9:00 AM",
    };
    const first = store.requestAppointment(request);
    expect(first?.status).toBe("requested");
    expect(store.requestAppointment(request)).toBeNull();
    store.cancelAppointment(first!.id);
    expect(store.requestAppointment(request)).not.toBeNull();
  });
});

describe("summary", () => {
  it("contains only the sections it is given", async () => {
    await store.enterDemo("demo_account");
    const sections = buildSummary(store.getState());
    expect(sections.map((s) => s.id)).toContain("allergies");
    const text = summaryToText(
      "Joel Yahaya",
      "Greenleaf",
      sections.filter((s) => s.id === "medications"),
      "",
    );
    expect(text).toContain("Amlodipine");
    expect(text).not.toContain("Penicillin");
  });
});
