import { Linking } from "react-native";
import { router } from "expo-router";
import { AuthScreen } from "@/components/auth";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui";

const SUPPORT_EMAIL = "info@takehealthglobal.com";

/** The server can't send reset emails yet, so this points to people who can help. */
export default function ForgotPassword() {
  const email = () =>
    void Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Reset my app password")}`,
    ).catch(() => toast(`Write to ${SUPPORT_EMAIL}`));

  return (
    <AuthScreen
      title="Forgot password"
      subtitle={`The TakeHealth team can help you get back in. Write to ${SUPPORT_EMAIL} from the email address on your account.`}
    >
      <Button title="Email TakeHealth" onPress={email} />
      <Button
        title="Back to sign in"
        variant="ghost"
        onPress={() => router.dismissTo("/sign-in")}
      />
    </AuthScreen>
  );
}
