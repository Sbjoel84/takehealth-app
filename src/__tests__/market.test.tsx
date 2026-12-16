import { Alert, Linking } from "react-native";
import { setStringAsync } from "expo-clipboard";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { naira, whenText, type Payment } from "@/lib/market";
import { store } from "@/lib/store";
import { fakeServer } from "@/test-utils/fakeServer";

jest.mock("@expo-google-fonts/sora", () => ({ useFonts: () => [true, null] }));
jest.mock("@expo-google-fonts/manrope", () => ({}));

const boot = (initialUrl: string) => renderRouter("./src/app", { initialUrl });
const press = async (name: string | RegExp) => {
  await fireEvent.press(await screen.findByRole("button", { name }));
};

const SLOT = "2099-03-02T08:00:00.000Z";
const service = {
  id: "s1",
  name: "Dental check-up",
  description: null,
  priceKobo: 1_500_000,
  durationMinutes: 30,
};
const facility = {
  id: "f1",
  name: "Iroko Dental",
  category: { code: "DENTAL", name: "Dental clinic" },
  type: "Dental clinic",
  description: null,
  phone: "0803 111 2222",
  email: null,
  website: null,
  address: "1 Marina",
  city: "Lagos",
  state: "Lagos",
  lat: 6.45,
  lng: 3.39,
  hours: [{ day: 1, open: "00:00", close: "24:00" }],
  openNow: true,
  services: [service],
  insurers: [],
  distanceKm: null,
  branches: [],
  payment: { direct: true, platform: true },
};
const payment: Payment = {
  reference: "TH-1",
  description: "Dental check-up at Iroko Dental",
  method: "PLATFORM",
  seller: { name: "Iroko Dental" },
  amountKobo: 1_500_000,
  refundedKobo: 0,
  status: "PENDING",
  checkoutUrl: "https://checkout.example/TH-1",
  receiptNumber: null,
  paidAt: null,
  createdAt: "2026-01-05T09:00:00.000Z",
};

let server: ReturnType<typeof fakeServer>;
let openURL: jest.SpyInstance;
const callsTo = (path: string) => server.calls.filter((c) => c.path === path);

beforeEach(async () => {
  server = fakeServer();
  server.routes = {
    "GET /api/directory/meta": {
      categories: [{ code: "DENTAL", name: "Dental clinic" }],
      website: "https://site.example",
    },
    "GET /api/directory/facilities": {
      data: [facility],
      meta: { page: 1, total: 1, totalPages: 1 },
    },
    "GET /api/directory/facilities/f1": facility,
    "GET /api/directory/facilities/f1/slots": { data: [SLOT] },
    "GET /api/client/bookings": { data: [] },
  };
  openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined as never);
  await AsyncStorage.clear();
  await act(async () => {
    await store.resetSample();
  });
});
afterEach(async () => {
  openURL.mockRestore();
  await act(async () => store.signOut());
});

const signUp = () =>
  act(async () =>
    store.signUp({
      fullName: "Bola Ade",
      email: "bola@example.com",
      phone: "0803 000 0000",
      password: "longenough",
    }),
  );

describe("verified facilities", () => {
  it("are open to visitors, who sign in only to book", async () => {
    await boot("/directory");
    await fireEvent.press(await screen.findByRole("link", { name: "Iroko Dental" }));
    expect(await screen.findByText("Verified by TakeHealth")).toBeTruthy();
    expect(screen.getByText("₦15,000")).toBeTruthy();
    expect(screen.getByText("24 hours")).toBeTruthy();
    await press("Book a visit");
    expect(await screen.findByText("Welcome back")).toBeTruthy();
    expect(server.calls.some((c) => c.path.startsWith("/api/client"))).toBe(false);
  });

  it("near me sends only a rounded position", async () => {
    await boot("/directory");
    await press("Near me");
    await screen.findByRole("button", { name: "Near me: on" });
    const last = server.calls.filter((c) => c.path.startsWith("/api/directory/facilities?")).pop()!;
    expect(last.path).toContain("lat=6.457&lng=3.395&");
  });

  it("puts only known facilities on the map and opens the one tapped", async () => {
    const evil = { ...facility, name: "</script><script>alert(1)</script>" };
    server.routes["GET /api/directory/facilities"] = {
      data: [evil],
      meta: { page: 1, total: 1, totalPages: 1 },
    };
    await boot("/directory");
    await press("Show map");
    const map = await screen.findByLabelText("Map of facilities");
    expect(map.props.source.html).not.toContain("<script>alert");
    await fireEvent(map, "message", { nativeEvent: { data: "something-else" } });
    expect(screen.queryByText("Verified by TakeHealth")).toBeNull();
    await fireEvent(map, "message", { nativeEvent: { data: "f1" } });
    expect(await screen.findByText("Verified by TakeHealth")).toBeTruthy();
  });

  it("says when the server has no directory yet", async () => {
    server.routes = {};
    await boot("/directory");
    expect(await screen.findByText(/isn't ready for the app yet/)).toBeTruthy();
    expect(screen.queryByText("Register your facility")).toBeNull();
  });

  it("shows the server's own reason for a missing facility", async () => {
    server.routes["GET /api/directory/facilities/f1"] = new Error("Facility not found.");
    await boot("/directory/f1");
    expect(await screen.findByText("Facility not found.")).toBeTruthy();
  });
});

describe("booking and paying", () => {
  it("books a free time and is paid only when the server says so", async () => {
    server.routes["POST /api/client/bookings"] = { id: "b1" };
    server.routes["POST /api/client/bookings/b1/pay"] = payment;
    server.routes["POST /api/client/payments/TH-1/verify"] = payment;
    await signUp();
    await boot("/directory/f1");
    await press("Book a visit");
    await fireEvent.press(await screen.findByRole("radio", { name: "9:00 AM" }));
    await press("Book and pay ₦15,000");

    expect(await screen.findByText("Not confirmed yet")).toBeTruthy();
    expect(callsTo("/api/client/bookings").find((c) => c.body)!.body).toEqual({
      facilityId: "f1",
      serviceId: "s1",
      scheduledAt: SLOT,
      paymentMethod: "PLATFORM",
      phone: "0803 000 0000",
    });
    expect(openURL).toHaveBeenCalledWith("https://checkout.example/TH-1");
    expect(screen.queryByText("Payment confirmed")).toBeNull();

    server.routes["POST /api/client/payments/TH-1/verify"] = {
      ...payment,
      status: "SUCCESS",
      receiptNumber: "RCT-1",
      paidAt: payment.createdAt,
    };
    await press("I've paid, check again");
    expect(await screen.findByText("Payment confirmed")).toBeTruthy();
    expect(screen.getByText("RCT-1")).toBeTruthy();
  });

  it("shows the account for a bank transfer and sends the receipt", async () => {
    const transfer = {
      bankName: "Test Bank",
      accountName: "TakeHealth Test",
      accountNumber: "0123456789",
      proofSentAt: null as string | null,
      declinedBecause: null,
    };
    const unpaid = { ...payment, checkoutUrl: null, byTransfer: true, transfer };
    server.routes["POST /api/client/bookings"] = { id: "b1" };
    server.routes["POST /api/client/bookings/b1/pay"] = unpaid;
    server.routes["POST /api/client/payments/TH-1/verify"] = unpaid;
    server.routes["POST /api/client/payments/TH-1/receipt"] = {
      ...unpaid,
      transfer: { ...transfer, proofSentAt: "2026-01-05T09:10:00.000Z" },
    };
    await signUp();
    await boot("/directory/f1");
    await press("Book a visit");
    await fireEvent.press(await screen.findByRole("radio", { name: "9:00 AM" }));
    await press("Book and pay ₦15,000");

    expect(await screen.findByText("Pay by bank transfer")).toBeTruthy();
    expect(screen.getByText("0123456789")).toBeTruthy();
    expect(screen.getByText("Test Bank")).toBeTruthy();
    expect(openURL).not.toHaveBeenCalled();
    await press("Copy account number");
    expect(setStringAsync).toHaveBeenCalledWith("0123456789");
    await press("Copy amount");
    expect(setStringAsync).toHaveBeenLastCalledWith("15000");

    await press("I've paid, send my receipt");
    expect(await screen.findByText("We're checking your payment")).toBeTruthy();
    expect(callsTo("/api/client/payments/TH-1/receipt")[0]!.body).toEqual({
      fileName: "file.pdf",
      mimeType: "application/pdf",
      data: "JVBERg==",
    });
    expect(screen.queryByText("Payment confirmed")).toBeNull();
    expect(screen.queryByText("0123456789")).toBeNull();
  });

  it("shows why a booking was refused and checks the times again", async () => {
    server.routes["POST /api/client/bookings"] = new Error("That time has just been taken.");
    await signUp();
    await boot("/directory/f1");
    await press("Book a visit");
    await fireEvent.press(await screen.findByRole("radio", { name: "9:00 AM" }));
    const slotCalls = () => server.calls.filter((c) => c.path.includes("/slots")).length;
    const before = slotCalls();
    await press("Book and pay ₦15,000");
    expect(await screen.findByText("That time has just been taken.")).toBeTruthy();
    await waitFor(() => expect(slotCalls()).toBe(before + 1));
  });

  it("lists bookings and cancels one after asking", async () => {
    server.routes["GET /api/client/bookings"] = {
      data: [
        {
          id: "b1",
          scheduledAt: SLOT,
          status: "CONFIRMED",
          cancelReason: null,
          paymentMethod: "DIRECT",
          paymentStatus: "UNPAID",
          priceKobo: 1_500_000,
          facility: { id: "f1", name: "Iroko Dental" },
          facilityService: { id: "s1", name: "Dental check-up" },
        },
      ],
    };
    server.routes["POST /api/client/bookings/b1/cancel"] = {};
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await signUp();
    await boot("/care");
    expect(await screen.findByText("Mon, 2 Mar 2099, 9:00 AM")).toBeTruthy();
    await press("Cancel");
    expect(callsTo("/api/client/bookings/b1/cancel")).toHaveLength(0);
    await act(async () => alert.mock.calls[0]![2]![1]!.onPress!());
    expect(callsTo("/api/client/bookings/b1/cancel")).toHaveLength(1);
    alert.mockRestore();
  });

  it("shows the price of a plan before buying it", async () => {
    const plan = {
      id: "p1",
      name: "Premium",
      description: null,
      rank: 2,
      entitlements: [],
      prices: [{ cycle: "MONTHLY", amountKobo: 500_000 }],
    };
    server.routes["GET /api/client/subscription"] = { subscription: null };
    server.routes["GET /api/directory/plans"] = { data: [plan] };
    server.routes["POST /api/client/subscription/quote"] = {
      kind: "NEW",
      creditKobo: 0,
      discountKobo: 100_000,
      totalKobo: 400_000,
      startsAt: "2026-01-05T09:00:00.000Z",
      endsAt: "2026-02-05T09:00:00.000Z",
    };
    server.routes["POST /api/client/subscription"] = { payment };
    server.routes["POST /api/client/payments/TH-1/verify"] = payment;
    await signUp();
    await boot("/care?tab=plan");
    await press("Choose Premium");
    await press("See the price");
    await press("Pay ₦4,000");
    expect(await screen.findByText("Not confirmed yet")).toBeTruthy();
    expect(openURL).toHaveBeenCalledWith("https://checkout.example/TH-1");
  });

  it("saves insurance for the insurer to check", async () => {
    server.routes["GET /api/client/insurance"] = { data: [] };
    server.routes["GET /api/directory/insurers"] = {
      data: [{ id: "i1", name: "Baobab HMO", plans: [] }],
    };
    server.routes["PUT /api/client/insurance"] = {};
    await signUp();
    await boot("/care?tab=insurance");
    await press("Baobab HMO");
    await fireEvent.changeText(screen.getByLabelText("Member number"), "M-1");
    await press("Save");
    await waitFor(() =>
      expect(callsTo("/api/client/insurance").find((c) => c.body)?.body).toEqual({
        partnerId: "i1",
        planId: null,
        memberNumber: "M-1",
        holderName: "Bola Ade",
      }),
    );
  });

  it("keeps guests and visitors out of bookings and payments", async () => {
    await act(async () => {
      await store.enterGuest();
    });
    await boot("/care");
    expect(await screen.findByText("Find a facility")).toBeTruthy();
    expect(server.calls.some((c) => c.path.startsWith("/api/client"))).toBe(false);
  });
});

it("shows money and Nigerian time", () => {
  expect(naira(1_500_000)).toBe("₦15,000");
  expect(naira(1_505)).toBe("₦15.05");
  expect(naira(null)).toBe("Price on request");
  expect(whenText("2026-01-31T23:30:00.000Z")).toBe("Sun, 1 Feb 2026, 12:30 AM");
});
