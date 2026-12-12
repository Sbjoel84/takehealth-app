import { StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { store } from "@/lib/store";
import { loadTheme } from "@/theme";
import { fakeServer } from "@/test-utils/fakeServer";

jest.mock("@expo-google-fonts/sora", () => ({ useFonts: () => [true, null] }));
jest.mock("@expo-google-fonts/manrope", () => ({}));

/** Boots the real route tree from src/app. */
const boot = (initialUrl: string) => renderRouter("./src/app", { initialUrl });
const press = async (name: string | RegExp) => {
  await fireEvent.press(await screen.findByRole("button", { name }));
};

beforeEach(async () => {
  fakeServer();
  await AsyncStorage.clear();
  await act(async () => store.resetSample());
});

describe("app", () => {
  it("sends signed-out visitors to onboarding, not to health data", async () => {
    await boot("/my-health");
    expect(await screen.findByText(/Your health journey starts/)).toBeTruthy();
  });

  it("needs valid details and consent to sign up, then opens an empty home screen", async () => {
    await boot("/sign-up");
    await press("Create account");
    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Full name"), "Bola Ade");
    await fireEvent.changeText(screen.getByLabelText("Email"), "bola@example.com");
    await fireEvent.changeText(screen.getByLabelText("Phone number"), "0803 000 0000");
    await fireEvent.changeText(screen.getByLabelText("Password"), "longenough");
    await press("Create account");
    expect(await screen.findByText(/Turn this on to create an account/)).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
    await fireEvent(screen.getByLabelText(/^Agree to TakeHealth/), "valueChange", true);
    await press("Create account");
    expect(await screen.findByText("Hello, Bola")).toBeTruthy();
    expect(screen.getByText("No upcoming visits")).toBeTruthy();
    expect(await screen.findByText(/TakeHealth is reviewing your registration/)).toBeTruthy();
    await act(async () => store.signOut());
  });

  it("goes from onboarding to sign-up", async () => {
    await boot("/");
    await press("Skip");
    expect(await screen.findByText("Create your account")).toBeTruthy();
    expect(store.getState().onboarded).toBe(true);
  });

  it("opens the home screen as a guest and returns to sign-in on sign-out", async () => {
    await act(async () => store.completeOnboarding());
    await boot("/");
    await press("Continue as guest");
    expect(await screen.findByText("Hello, Guest")).toBeTruthy();
    await act(async () => store.signOut());
    expect(await screen.findByText("Welcome back")).toBeTruthy();
    expect(screen.queryByText("Hello, Guest")).toBeNull();
  });

  it.each([
    ["/dashboard", "Latest readings"],
    ["/find-care", "Or start from a concern"],
    ["/assessment", "What's troubling you?"],
    ["/my-health", "Trends"],
    ["/profile", "Medical profile"],
    ["/appointments", "Your visits"],
    ["/summary", "Prepare for your visit"],
    ["/notifications", "Lab results added"],
    ["/edit-profile", "Care preferences"],
    ["/facilities/fac-003", "Tests on site"],
    ["/facilities/nope", "Facility not found"],
    ["/products", "Corporate / Enterprise Plan"],
    ["/products/dental", "BASIC DENTAL PLAN"],
    ["/products/nope", "Service not found"],
  ])("renders %s", async (url, text) => {
    await store.enterGuest();
    await boot(url);
    expect(await screen.findByText(text)).toBeTruthy();
  });

  it("switches between light and dark mode and remembers the choice", async () => {
    const titleColor = () => StyleSheet.flatten(screen.getByText("Hello, Guest").props.style).color;
    await store.enterGuest();
    await boot("/dashboard");
    await screen.findByText("Hello, Guest");
    const light = titleColor();
    await press("Switch to dark mode");
    expect(titleColor()).not.toBe(light);
    expect(await AsyncStorage.getItem("takehealth:v1:theme")).toBe("dark");
    await press("Switch to light mode");
    expect(titleColor()).toBe(light);
    await AsyncStorage.setItem("takehealth:v1:theme", "dark");
    await act(loadTheme);
    expect(titleColor()).not.toBe(light);
    await press("Switch to light mode");
  });

  it("puts emergency guidance ahead of matches when a red flag is chosen", async () => {
    await store.enterGuest();
    await boot("/assessment");
    await press(/Chest & breathing/);
    await press("Severe difficulty breathing");
    expect(await screen.findByText("Get emergency care now")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Call 112" })).toBeTruthy();
    expect(screen.queryByText("Your matches")).toBeNull();
  });

  it("completes an assessment and shows matches", async () => {
    await store.enterGuest();
    await boot("/assessment");
    const choose = async (name: string) =>
      fireEvent.press(await screen.findByRole("radio", { name }));
    await press(/Chest & breathing/);
    await press("None of these");
    await choose("Today");
    await press("Continue");
    await choose("9");
    await press("Continue");
    await choose("Sharp pain");
    await press("Continue");
    await press("See my matches");
    expect(await screen.findByText("Your matches")).toBeTruthy();
    expect(store.getState().assessment?.need.urgency).toBe("urgent");
    expect(
      screen.getByRole("button", { name: "View details for Lagoonview Specialist Hospital" }),
    ).toBeTruthy();
  });

  it("finds a service and requests one of its treatments", async () => {
    await store.enterGuest();
    const before = store.getState().appointments.length;
    await boot("/products");
    await fireEvent.changeText(await screen.findByLabelText("Search services"), "hot stone");
    expect(screen.queryByText("Gym Services")).toBeNull();
    await press(/^Spa and Wellness/);
    await press("Massage Therapy Services");
    await press("Request Hot Stone Massage");
    const days = (await screen.findAllByRole("radio")).filter((r) =>
      /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) /.test(r.props.accessibilityLabel),
    );
    await fireEvent.press(days[2]!);
    await press("Save request");
    await waitFor(() => expect(store.getState().appointments).toHaveLength(before + 1));
    expect(store.getState().appointments[0]).toMatchObject({
      facilityId: "service-spa",
      facilityName: "TakeHealth Spa and Wellness",
      reason: "Hot Stone Massage (₦40,000)",
    });
    expect(await screen.findByText("Hot Stone Massage (₦40,000)")).toBeTruthy();
  });

  it("requires a day before saving an appointment request", async () => {
    await store.enterGuest();
    const before = store.getState().appointments.length;
    await boot("/facilities/fac-002");
    await press("Request appointment");
    await fireEvent.changeText(await screen.findByLabelText("Reason for visit"), "Check-up");
    await press("Save request");
    expect(await screen.findByText("Choose a preferred day.")).toBeTruthy();
    const days = screen
      .getAllByRole("radio")
      .filter((r) => /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) /.test(r.props.accessibilityLabel));
    await fireEvent.press(days[2]!);
    await press("Save request");
    await waitFor(() => expect(store.getState().appointments).toHaveLength(before + 1));
    expect(store.getState().appointments[0]!.status).toBe("requested");
    expect(await screen.findByText("Your visits")).toBeTruthy();
  });
});
