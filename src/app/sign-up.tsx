import { useState } from "react";
import { Switch, View } from "react-native";
import { router } from "expo-router";
import { AuthPrompt, AuthScreen } from "@/components/auth";
import { toast } from "@/components/toast";
import { Button, Field, Notice, Txt } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { isValidEmail } from "@/lib/format";
import { store } from "@/lib/store";
import { useColors } from "@/theme";

export default function SignUp() {
  const colors = useColors();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const errors = {
    fullName: fullName.trim() ? null : "Enter your full name",
    email: isValidEmail(email) ? null : "Enter a valid email address",
    phone: phone.replace(/\D/g, "").length >= 7 ? null : "Enter your phone number",
    password: password.length >= 8 ? null : "Use at least 8 characters",
  };

  // Creating the account flips the route guard, so the router leaves this screen by itself.
  const submit = async () => {
    setSubmitted(true);
    setProblem(null);
    if (Object.values(errors).some(Boolean) || !agreed) return;
    setBusy(true);
    try {
      await store.signUp({ fullName, email, phone, password });
      toast("Account created");
    } catch (e) {
      setProblem(
        e instanceof ApiError ? e.message : "Couldn't create your account. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Your profile starts empty, and you choose what to add."
    >
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      <Field
        label="Full name"
        value={fullName}
        onChangeText={setFullName}
        placeholder="e.g. Joel Yahaya"
        autoComplete="name"
        autoCapitalize="words"
        error={submitted ? errors.fullName : null}
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        error={submitted ? errors.email : null}
      />
      <Field
        label="Phone number"
        value={phone}
        onChangeText={setPhone}
        placeholder="e.g. 0803 000 0000"
        keyboardType="phone-pad"
        autoComplete="tel"
        error={submitted ? errors.phone : null}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        onSubmitEditing={() => void submit()}
        error={submitted ? errors.password : null}
      />
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Switch
          accessibilityLabel="Agree to TakeHealth storing and reviewing my information"
          value={agreed}
          onValueChange={setAgreed}
          trackColor={{ true: colors.primary, false: colors.inputBorder }}
          thumbColor="#ffffff"
        />
        <Txt v="caption" style={{ flex: 1 }}>
          I agree that TakeHealth stores what I enter in this app, including my health information,
          and that its team reviews it to arrange my care.
        </Txt>
      </View>
      {submitted && !agreed ? (
        <Notice tone="error">
          Turn this on to create an account, or continue as a guest without sending anything.
        </Notice>
      ) : null}
      <Button title="Create account" loading={busy} onPress={() => void submit()} />
      <Button
        title="Continue as guest"
        variant="outline"
        onPress={() => void store.enterDemo("guest")}
      />
      <AuthPrompt
        text="Already have an account?"
        link="Sign in"
        onPress={() => router.replace("/sign-in")}
      />
    </AuthScreen>
  );
}
