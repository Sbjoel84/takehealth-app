import type { Profile } from "@/data/types";

export const GENDER_LABELS: Record<Exclude<Profile["gender"], "">, string> = {
  female: "Female",
  male: "Male",
  non_binary: "Non-binary",
  prefer_not_to_say: "Prefer not to say",
};

export const CONSULTATION_LABELS: Record<Profile["preferences"]["consultationMethod"], string> = {
  no_preference: "No preference",
  in_person: "In person",
  video: "Video",
  home_visit: "Home visit",
};
