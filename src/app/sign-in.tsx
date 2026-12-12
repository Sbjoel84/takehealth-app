import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { AuthPrompt, AuthScreen } from "@/components/auth";
import { toast } from "@/components/toast";
import { Button, Field, LinkText, Notice, Txt } from "@/components/ui";
import { isValidEmail } from "@/lib/format";
import { store } from "@/lib/store";
import { colors } from "@/theme";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const emailError = isValidEmail(email) ? null : "Enter a valid email address";
  const passwordError = password ? null : "Enter your password";

  // Signing in flips the route guard, so the router leaves this screen by itself.
  const submit = async () => {
    setSubmitted(true);
    setNotFound(false);
    if (emailError || passwordError) return;
    setBusy(true);
    const ok = await store.signIn(email);
    setBusy(false);
    if (ok) toast("Welcome back");
    else setNotFound(true);
  };

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to continue your health journey.">
      <Notice>
        Demo mode: accounts exist only on this device and passwords are not checked or stored.
      </Notice>
      {notFound ? (
        <Notice tone="error">
          There's no account for this email on this device. Create one, or use the demo account
          below.
        </Notice>
      ) : null}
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
        title="Use the demo account (Adaeze O.)"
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
