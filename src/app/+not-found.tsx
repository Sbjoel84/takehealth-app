import { router } from "expo-router";
import { Compass } from "@/components/icons";
import { Screen } from "@/components/layout";
import { Button, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <Screen back="Not found">
      <EmptyState
        icon={Compass}
        title="This screen doesn't exist"
        body="The link may be old or mistyped."
        action={<Button title="Go home" onPress={() => router.replace("/")} />}
      />
    </Screen>
  );
}
