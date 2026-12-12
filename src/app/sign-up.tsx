import { useState } from "react";
import { router } from "expo-router";
import { AuthPrompt, AuthScreen } from "@/components/auth";
import { toast } from "@/components/toast";
import { Button, Field, Notice } from "@/components/ui";
import { isValidEmail } from "@/lib/format";
import { store } from "@/lib/store";

export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(false);

  const errors = {
    name: name.trim() ? null : "Enter your full name",
    email: isValidEmail(email) ? null : "Enter a valid email address",
    password: password.length >= 8 ? null : "Use at least 8 characters",
  };

  // Creating the account flips the route guard, so the router leaves this screen by itself.
  const submit = async () => {
    setSubmitted(true);
    setTaken(false);
    if (errors.name || errors.email || errors.password) return;
    setBusy(true);
    const ok = await store.signUp(name, email);
    setBusy(false);
    if (ok) toast("Account created on this device");
    else setTaken(true);
  };

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Your profile starts empty, and you choose what to add."
    >
      <Notice>
        Demo mode: your details stay on this device. Nothing is uploaded and your password is not
        stored.
      </Notice>
      {taken ? (
        <Notice tone="error">
          This email already has an account on this device. Sign in instead.
        </Notice>
      ) : null}
      <Field
        label="Full name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Adaeze Okafor"
        autoComplete="name"
        autoCapitalize="words"
        error={submitted ? errors.name : null}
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
