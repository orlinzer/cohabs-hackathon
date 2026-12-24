import type {
  AvailabilitySlot,
  GroupSizePref,
  MeetupOrigin,
} from "@/lib/community-types";

export const ORIGIN_LABELS: Record<MeetupOrigin, string> = {
  auto_match: "Alfred Matched",
  member_meetup: "Resident Meetup",
  ambassador: "House Ambassador",
  coffee_roulette: "Global Meetup",
};

export const DAY_PILLS: { id: string; label: string; slot: AvailabilitySlot }[] = [
  { id: "mon", label: "Mon", slot: "weekday_morn" },
  { id: "tue", label: "Tue", slot: "lunch_break" },
  { id: "wed", label: "Wed", slot: "weekday_eve" },
  { id: "thu", label: "Thu", slot: "lunch_break" },
  { id: "fri", label: "Fri", slot: "fri_eve" },
  { id: "sat", label: "Sat", slot: "sat_aft" },
  { id: "sun", label: "Sun", slot: "sun_aft" },
];

export const GROUP_PILLS: { id: GroupSizePref; label: string }[] = [
  { id: "buddy", label: "2–3 Cozy" },
  { id: "small", label: "3–5 Small" },
  { id: "group", label: "6–8 Social" },
  { id: "any", label: "Any size" },
];
