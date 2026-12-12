import { Image } from "expo-image";

// Width divided by height of assets/takehealth-logo.png.
const ASPECT_RATIO = 960 / 226;

/** The TakeHealth wordmark, sized by height. */
export function Logo({ height = 32 }: { height?: number }) {
  return (
    <Image
      source={require("../../assets/takehealth-logo.png")}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel="TakeHealth"
      style={{ height, width: height * ASPECT_RATIO }}
    />
  );
}
