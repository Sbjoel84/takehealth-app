import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Sharing from "expo-sharing";
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { store, syncNow } from "@/lib/store";
import { fakeServer } from "@/test-utils/fakeServer";

jest.mock("@expo-google-fonts/sora", () => ({ useFonts: () => [true, null] }));
jest.mock("@expo-google-fonts/manrope", () => ({}));

/** What people and the team do on the website has to show in the app. */
const boot = (initialUrl: string) => renderRouter("./src/app", { initialUrl });
const press = async (name: string | RegExp) => {
  await fireEvent.press(await screen.findByRole("button", { name }));
};
const bola = {
  fullName: "Bola Ade",
  email: "bola@example.com",
  phone: "0803 000 0000",
  password: "longenough",
};
const record = {
  profile: {
    phone: "0803 999 9999",
    dateOfBirth: "1990-04-02",
    gender: "female" as const,
    area: "Yaba",
    emergencyContactName: "Tola Ade",
    emergencyContactPhone: "",
  },
  appointmentTimes: "Weekday mornings",
  allergies: ["Penicillin"],
  history: ["Asthma"],
};
let server: ReturnType<typeof fakeServer>;
const callsTo = (path: string) => server.calls.filter((c) => c.path === path && c.body);

beforeEach(async () => {
  server = fakeServer();
  server.status = "APPROVED";
  await store.signOut();
  await AsyncStorage.clear();
  await act(async () => store.signUp(bola));
  await act(() => syncNow());
});
afterEach(() => act(async () => store.signOut()));

describe("details given to the website", () => {
  it("fill the app's profile, and what is then changed in the app wins", async () => {
    server.state = { record };
    await act(() => syncNow());
    let s = store.getState();
    expect(s.profile).toMatchObject({ area: "Yaba", phone: "0803 999 9999", gender: "female" });
    expect(s.profile.preferences.appointmentTimes).toBe("Weekday mornings");
    expect(s.medical.allergies.map((a) => a.label)).toEqual(["Penicillin"]);
    expect(s.medical.history.map((a) => a.detail)).toEqual(["Asthma"]);

    await act(async () => {
      store.updateProfile({ area: "Ikeja" });
      store.removeMedicalItem("allergies", s.medical.allergies[0]!.id);
      await syncNow();
    });
    await act(() => syncNow());
    s = store.getState();
    expect(s.profile.area).toBe("Ikeja");
    expect(s.profile.emergencyContactName).toBe("Tola Ade");
    expect(s.medical.allergies).toEqual([]);
  });

  it("are not needed: an older server without them still works", async () => {
    expect(store.getState()).toMatchObject({ registration: "APPROVED", unreadMessages: 0 });
    expect(store.getState().profile.phone).toBe("0803 000 0000");
  });
});

it("shows a visit the team arranged, which only the team can change", async () => {
  server.state = {
    visits: [
      {
        id: "v1",
        status: "confirmed",
        scheduledAt: "2099-01-05T09:00:00.000Z",
        providerName: "Dr Team",
        serviceId: "gym",
        serviceTitle: "Gym Services",
        cancelReason: null,
        createdAt: "2026-01-05T09:00:00.000Z",
      },
    ],
  };
  await act(() => syncNow());
  await boot("/appointments");
  expect(await screen.findByText("Dr Team")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Reschedule" })).toBeNull();
  store.cancelAppointment("v1");
  expect(store.getState().appointments[0]!.status).toBe("confirmed");
  expect(store.getState().outbox).toEqual([]);
});

it("uses the server's prices, and sells a plan paid by bank transfer", async () => {
  const option = (name: string, priceText: string) => ({ name, includes: `${name} pack`, priceText });
  server.routes["GET /api/services"] = {
    services: [
      {
        id: "gym",
        title: "Gym Services",
        tagline: "Move",
        description: "Gym",
        image: "https://example.com/gym.jpg",
        highlights: [],
        plans: [
          {
            planId: "basic",
            name: "BASIC",
            description: "Start",
            priceText: "From ₦21,500",
            billingText: "Month",
            features: [],
            options: [option("Regular", "₦21,500"), option("Classic", "₦60,000")],
          },
        ],
      },
    ],
  };
  const order = {
    id: "o1",
    serviceTitle: "Gym Services",
    planName: "BASIC",
    optionName: "Classic",
    amount: 60000,
    status: "AWAITING_PAYMENT",
    clientMessage: null,
    createdAt: "2026-01-05T09:00:00.000Z",
  };
  server.routes["POST /api/app/plan-orders"] = { order };
  server.routes["GET /api/app/plan-orders"] = {
    data: [order],
    payment: { bankName: "Test Bank", accountName: "TakeHealth", accountNumber: "0123456789" },
  };
  server.routes["POST /api/app/plan-orders/o1/receipt"] = { order };

  await boot("/products/gym");
  expect(await screen.findByText("From ₦21,500 / Month")).toBeTruthy();
  await press("Buy BASIC");
  await fireEvent.press(await screen.findByRole("radio", { name: "Classic" }));
  await press("Place order");
  expect(await screen.findByText("0123456789")).toBeTruthy();
  expect(callsTo("/api/app/plan-orders")[0]!.body).toEqual({
    serviceId: "gym",
    planId: "basic",
    option: "Classic",
  });
  await press("Send receipt");
  await waitFor(() =>
    expect(callsTo("/api/app/plan-orders/o1/receipt")[0]?.body).toEqual({
      fileName: "file.pdf",
      mimeType: "application/pdf",
      data: "JVBERg==",
    }),
  );
});

it("sends, opens and removes documents", async () => {
  const doc = (id: string, title: string, uploadedByClient: boolean) => ({
    id,
    title,
    type: "LAB_RESULT",
    fileName: "a.pdf",
    mimeType: "application/pdf",
    uploadedByClient,
    verifiedAt: null,
    createdAt: "2026-01-05T09:00:00.000Z",
  });
  server.routes["GET /api/me/documents"] = {
    data: [doc("d1", "From us", false), doc("d2", "Mine", true)],
  };
  server.routes["POST /api/me/documents"] = {};
  server.routes["DELETE /api/me/documents/d2"] = {};
  await boot("/documents");
  await press("Open From us");
  await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalled());
  expect(screen.queryByRole("button", { name: "Remove From us" })).toBeNull();

  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await press("Remove Mine");
  await act(async () => alert.mock.calls[0]![2]![1]!.onPress!());
  expect(server.calls.some((c) => c.path === "/api/me/documents/d2")).toBe(true);
  alert.mockRestore();

  await press("Add a document");
  await fireEvent.changeText(await screen.findByLabelText("Title"), "Blood test");
  await press("Choose a file");
  expect(await screen.findByText("file.pdf")).toBeTruthy();
  await press("Send document");
  await waitFor(() =>
    expect(callsTo("/api/me/documents")[0]?.body).toMatchObject({
      title: "Blood test",
      type: "MEDICAL_RECORD",
      data: "JVBERg==",
    }),
  );
});

it("shows the conversation with the team, clears the unread count and replies", async () => {
  server.state = { unreadMessages: 2 };
  server.routes["GET /api/me/messages"] = {
    data: [{ id: "m1", fromStaff: true, content: "Hello Bola", createdAt: "2026-01-05T09:00:00Z" }],
  };
  server.routes["POST /api/me/messages"] = {};
  await act(() => syncNow());
  expect(store.getState().unreadMessages).toBe(2);
  await boot("/messages");
  expect(await screen.findByText("Hello Bola")).toBeTruthy();
  await waitFor(() => expect(store.getState().unreadMessages).toBe(0));
  await fireEvent.changeText(screen.getByLabelText("Message to TakeHealth"), "Thank you");
  await press("Send");
  await waitFor(() =>
    expect(callsTo("/api/me/messages")[0]?.body).toEqual({ content: "Thank you" }),
  );
});

it.each(["/messages", "/documents", "/orders"])("keeps guests out of %s", async (url) => {
  await act(async () => store.signOut());
  await act(async () => store.enterGuest());
  server.calls.length = 0;
  await boot(url);
  await waitFor(() => expect(screen.queryByText("Go back")).toBeNull());
  expect(server.calls.some((c) => /\/api\/(me|app)\//.test(c.path))).toBe(false);
});
