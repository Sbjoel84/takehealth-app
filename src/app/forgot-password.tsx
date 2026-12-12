import { useState } from "react";
import { router } from "expo-router";
import { AuthScreen } from "@/components/auth";
import { Button, Field, Notice } from "@/components/ui";
import { isValidEmail } from "@/lib/format";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const valid = isValidEmail(email);
  const toSignIn = () => router.dismissTo("/sign-in");

  if (submitted && valid) {
    return (
      <AuthScreen
        title="Nothing was sent"
        subtitle={`This is a demo, so no email goes out. In the finished app, a secure reset link would go to ${email.trim()}.`}
      >
        <Button title="Back to sign in" onPress={toSignIn} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Forgot password"
      subtitle="Enter your email to see how the reset step works."
    >
      <Notice>Demo mode: the reset email is simulated.</Notice>
      <Field
        label="Email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setSubmitted(false);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        error={submitted && !valid ? "Enter a valid email address" : null}
      />
      <Button title="Send reset link" onPress={() => setSubmitted(true)} />
      <Button title="Back to sign in" variant="ghost" onPress={toSignIn} />
    </AuthScreen>
  );
}
