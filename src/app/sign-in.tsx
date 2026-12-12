import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { AuthPrompt, AuthScreen } from "@/components/auth";
import { toast } from "@/components/toast";
import { Button, Field, LinkText, Notice, Txt } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { isValidEmail } from "@/lib/format";
import { store } from "@/lib/store";
import { useColors } from "@/theme";

export default function SignIn() {
  const colors = useColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const emailError = isValidEmail(email) ? null : "Enter a valid email address";
  const passwordError = password ? null : "Enter your password";

  // Signing in flips the route guard, so the router leaves this screen by itself.
  const submit = async () => {
    setSubmitted(true);
    setProblem(null);
    if (emailError || passwordError) return;
    setBusy(true);
    try {
      await store.signIn(email, password);
      toast("Welcome back");
    } catch (e) {
      setProblem(
        !(e instanceof ApiError)
          ? "Couldn't sign you in. Please try again."
          : e.status === 401
            ? "That email and password don't match. If you registered on the website, you can sign in once your registration is approved."
            : e.message,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to continue your health journey.">
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        error={submitted ? emailError : null}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={() => void submit()}
        error={submitted ? passwordError : null}
      />
      <View style={{ alignItems: "flex-end" }}>
        <LinkText title="Forgot password?" onPress={() => router.push("/forgot-password")} />
      </View>
      <Button title="Sign in" loading={busy} onPress={() => void submit()} />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <Txt v="caption">or explore with sample data</Txt>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>
      <Button
        title="Use the demo account (Joel Y.)"
        variant="secondary"
        onPress={() => void store.enterDemo("demo_account")}
      />
      <Button
        title="Continue as guest"
        variant="outline"
        onPress={() => void store.enterDemo("guest")}
      />

      <AuthPrompt
        text="New here?"
        link="Create an account"
        onPress={() => router.replace("/sign-up")}
      />
    </AuthScreen>
  );
}
