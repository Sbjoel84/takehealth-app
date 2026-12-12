import { useState } from "react";
import { View } from "react-native";
import { Screen, goBack } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, ChipSelect, Field, Notice, Txt } from "@/components/ui";
import type { Profile } from "@/data/types";
import { isValidEmail, isValidPastDate } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/matching";
import { CONSULTATION_LABELS, GENDER_LABELS } from "@/lib/profile-options";
import { store } from "@/lib/store";

const toOptions = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }));

const GENDERS = toOptions(GENDER_LABELS);
const CONSULTATIONS = toOptions(CONSULTATION_LABELS);
const FACILITY_TYPES = toOptions({ no_preference: "No preference", ...FACILITY_TYPE_LABELS });

export default function EditProfile() {
  const [draft, setDraft] = useState(() => store.getState().profile);
  const [submitted, setSubmitted] = useState(false);

  const set = (changes: Partial<Profile>) => setDraft((d) => ({ ...d, ...changes }));
  const setPrefs = (changes: Partial<Profile["preferences"]>) =>
    setDraft((d) => ({ ...d, preferences: { ...d.preferences, ...changes } }));

  const errors = {
    fullName: draft.fullName.trim() ? null : "Enter your full name",
    email: isValidEmail(draft.email) ? null : "Enter a valid email address",
    dateOfBirth:
      !draft.dateOfBirth || isValidPastDate(draft.dateOfBirth)
        ? null
        : "Use year-month-day, for example 1990-04-12",
  };
  const invalid = Object.values(errors).some(Boolean);

  const save = () => {
    setSubmitted(true);
    if (invalid) return;
    store.updateProfile({ ...draft, fullName: draft.fullName.trim(), email: draft.email.trim() });
    goBack();
    toast("Profile saved on this device");
  };

  return (
    <Screen
      back="Edit profile"
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button title="Cancel" variant="outline" onPress={goBack} />
          <Button title="Save changes" style={{ flex: 1 }} onPress={save} />
        </View>
      }
    >
      {submitted && invalid ? (
        <Notice tone="error">Check the highlighted fields, then save again.</Notice>
      ) : null}

      <Card title="Personal information" style={{ gap: 16 }}>
        <Field
          label="Full name"
          value={draft.fullName}
          onChangeText={(fullName) => set({ fullName })}
          autoComplete="name"
          error={submitted ? errors.fullName : null}
        />
        <Field
          label="Contact email"
          value={draft.email}
          onChangeText={(email) => set({ email })}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          hint="Changing this doesn't change the email you sign in with."
          error={submitted ? errors.email : null}
        />
        <Field
          label="Phone number"
          value={draft.phone}
          onChangeText={(phone) => set({ phone })}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholder="+234 800 000 0000"
        />
        <Field
          label="Date of birth"
          value={draft.dateOfBirth}
          onChangeText={(dateOfBirth) => set({ dateOfBirth: dateOfBirth.trim() })}
          keyboardType="numbers-and-punctuation"
          placeholder="1990-04-12"
          hint="Year-month-day"
          error={submitted ? errors.dateOfBirth : null}
        />
        <View style={{ gap: 8 }}>
          <Txt v="label">Gender</Txt>
          <ChipSelect<Profile["gender"]>
            options={GENDERS}
            value={draft.gender}
            onChange={(gender) => set({ gender })}
          />
        </View>
        <Field
          label="Area"
          value={draft.area}
          onChangeText={(area) => set({ area })}
          placeholder="e.g. Yaba, Lagos"
        />
        <Field
          label="Preferred language"
          value={draft.preferredLanguage}
          onChangeText={(preferredLanguage) => set({ preferredLanguage })}
        />
      </Card>

      <Card title="Emergency contact (optional)" style={{ gap: 16 }}>
        <Field
          label="Contact's name"
          value={draft.emergencyContactName}
          onChangeText={(emergencyContactName) => set({ emergencyContactName })}
        />
        <Field
          label="Contact's phone"
          value={draft.emergencyContactPhone}
          onChangeText={(emergencyContactPhone) => set({ emergencyContactPhone })}
          keyboardType="phone-pad"
        />
      </Card>

      <Card title="Care preferences" style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <Txt v="label">Facility type</Txt>
          <ChipSelect
            options={FACILITY_TYPES}
            value={draft.preferences.facilityType as (typeof FACILITY_TYPES)[number]["value"]}
            onChange={(facilityType) => setPrefs({ facilityType })}
          />
        </View>
        <View style={{ gap: 8 }}>
          <Txt v="label">Consultation</Txt>
          <ChipSelect
            options={CONSULTATIONS}
            value={draft.preferences.consultationMethod}
            onChange={(consultationMethod) => setPrefs({ consultationMethod })}
          />
        </View>
        <Field
          label="Accessibility needs"
          value={draft.preferences.accessibilityNeeds}
          onChangeText={(accessibilityNeeds) => setPrefs({ accessibilityNeeds })}
          placeholder="e.g. step-free access"
        />
        <Field
          label="Best appointment times"
          value={draft.preferences.appointmentTimes}
          onChangeText={(appointmentTimes) => setPrefs({ appointmentTimes })}
          placeholder="e.g. weekday mornings"
        />
        <Field
          label="Budget"
          value={draft.preferences.budget}
          onChangeText={(budget) => setPrefs({ budget })}
          placeholder="e.g. up to ₦20,000 per visit"
        />
        <Field
          label="Insurance"
          value={draft.preferences.insurance}
          onChangeText={(insurance) => setPrefs({ insurance })}
          placeholder="e.g. your HMO"
        />
      </Card>
    </Screen>
  );
}
