import type { CohabsCategory, CommunityMember } from "./community-types";

export interface CohabsClub {
  id: string;
  city: string;
  name: string;
  category: CohabsCategory;
  description: string;
  memberCount: number;
  byCohabs: boolean;
  artwork:
    | "run-club"
    | "padel"
    | "hackathon"
    | "language"
    | "theater"
    | "book-club"
    | "cooking"
    | "generic";
}

export interface CohabsHouseStats {
  averageAge: number;
  nationalitiesCount: number;
  topInterests: { label: string; emoji: string }[];
  upcomingBirthdays: {
    memberId: string;
    name: string;
    dateLabel: string;
    avatarInitials: string;
  }[];
}

export interface CohabsTicketSummary {
  id: string;
  code: string;
  title: string;
  status: "SOLVED" | "IN PROGRESS";
  dateLabel: string;
  handler: string;
}

export interface CohabsPerk {
  id: string;
  name: string;
  offer: string;
  bgHex: string;
  textHex: string;
  shortMark: string;
}

export interface CohabsBadge {
  id: string;
  label: string;
  sublabel: string;
  earned: boolean;
}

export const COHABS_CLUBS: CohabsClub[] = [
  {
    id: "clb_bru_theater",
    city: "Brussels",
    name: "Theater and improv FR/EN",
    category: "Create",
    description: "Weekly bilingual improv & stage workshops across Brussels.",
    memberCount: 14,
    byCohabs: false,
    artwork: "theater",
  },
  {
    id: "clb_bru_kobido",
    city: "Brussels",
    name: "Kobido w/ Lou (massage)",
    category: "Connect",
    description: "Japanese facial wellness & house relaxation evenings.",
    memberCount: 16,
    byCohabs: false,
    artwork: "generic",
  },
  {
    id: "clb_bru_language",
    city: "Brussels",
    name: "Language Exchange Club 🌍",
    category: "Connect",
    description: "Practise French, Dutch, Spanish & English over casual drinks.",
    memberCount: 62,
    byCohabs: true,
    artwork: "language",
  },
  {
    id: "clb_bru_run",
    city: "Brussels",
    name: "Cohabs Run Club",
    category: "Move",
    description: "Easy 5K morning runs around Bois de la Cambre & Flagey.",
    memberCount: 48,
    byCohabs: true,
    artwork: "run-club",
  },
  {
    id: "clb_bru_padel",
    city: "Brussels",
    name: "Padel Friends",
    category: "Move",
    description: "Doubles every Thursday evening across Ixelles courts.",
    memberCount: 20,
    byCohabs: false,
    artwork: "padel",
  },
  {
    id: "clb_bru_travel",
    city: "Brussels",
    name: "Cohabs Travel Club",
    category: "Connect",
    description: "Weekend train escapes to Ghent, Antwerp, Paris & Ardennes.",
    memberCount: 39,
    byCohabs: true,
    artwork: "generic",
  },
  {
    id: "clb_bru_founders",
    city: "Brussels",
    name: "Founders Circle",
    category: "Connect",
    description: "Members building their own company or side project.",
    memberCount: 20,
    byCohabs: true,
    artwork: "hackathon",
  },
  {
    id: "clb_par_cooking",
    city: "Paris",
    name: "Cooking Lab",
    category: "Create",
    description: "One cuisine a month, cooked together with seasonal markets.",
    memberCount: 30,
    byCohabs: true,
    artwork: "cooking",
  },
  {
    id: "clb_par_board",
    city: "Paris",
    name: "Board Game Night",
    category: "Connect",
    description: "Weekly board games, Catan tournaments & snacks included.",
    memberCount: 28,
    byCohabs: false,
    artwork: "generic",
  },
  {
    id: "clb_par_yoga",
    city: "Paris",
    name: "Yoga at Home",
    category: "Move",
    description: "Sunday morning mobility & yoga in the shared living room.",
    memberCount: 20,
    byCohabs: true,
    artwork: "run-club",
  },
  {
    id: "clb_lon_book",
    city: "London",
    name: "Book Club",
    category: "Create",
    description: "One book a month, discussed over wine in West Hampstead.",
    memberCount: 30,
    byCohabs: true,
    artwork: "book-club",
  },
  {
    id: "clb_lon_cooking",
    city: "London",
    name: "Cooking Lab",
    category: "Create",
    description: "Sunday roast & global dinner nights with housemates.",
    memberCount: 24,
    byCohabs: true,
    artwork: "cooking",
  },
  {
    id: "clb_nyc_photo",
    city: "New York",
    name: "Photo Walks",
    category: "Create",
    description: "Exploring Brooklyn & Manhattan golden hour with a camera.",
    memberCount: 30,
    byCohabs: true,
    artwork: "generic",
  },
  {
    id: "clb_nyc_language",
    city: "New York",
    name: "Language Exchange",
    category: "Connect",
    description: "Multilingual rooftop hangouts across Brooklyn houses.",
    memberCount: 20,
    byCohabs: false,
    artwork: "language",
  },
  {
    id: "clb_mad_padel",
    city: "Madrid",
    name: "Madrid Padel Club",
    category: "Move",
    description: "Friendly padel matches followed by Chamberí tapas.",
    memberCount: 26,
    byCohabs: true,
    artwork: "padel",
  },
  {
    id: "clb_mil_cooking",
    city: "Milan",
    name: "Aperitivo & Pasta Lab",
    category: "Create",
    description: "Handmade pasta & aperitivo across Milanese houses.",
    memberCount: 22,
    byCohabs: true,
    artwork: "cooking",
  },
];

export const COHABS_PERKS: CohabsPerk[] = [
  {
    id: "perk-alfred",
    name: "Alfred Concierge",
    offer: "24/7 AI House Concierge & Instant Meetup Matching",
    bgHex: "#1E242B",
    textHex: "#FFFFFF",
    shortMark: "A",
  },
  {
    id: "perk-buddy",
    name: "Buddy",
    offer: "15% off specialty coffee & brunch near Ixelles",
    bgHex: "#FFFFFF",
    textHex: "#E11D48",
    shortMark: "BUDDY",
  },
  {
    id: "perk-cups",
    name: "Cups & Rolls",
    offer: "Free cinnamon roll with any morning espresso",
    bgHex: "#1E3A2F",
    textHex: "#FAF8F5",
    shortMark: "C&R",
  },
  {
    id: "perk-hellofresh",
    name: "Cohabs Dinner Kit",
    offer: "€3.50/person shared dinner box bundle inside Meetups",
    bgHex: "#C2E5CE",
    textHex: "#141413",
    shortMark: "KIT",
  },
  {
    id: "perk-art",
    name: "Art Brussels",
    offer: "2-for-1 member gallery passes",
    bgHex: "#FFFFFF",
    textHex: "#141413",
    shortMark: "art",
  },
];

const INTEREST_EMOJI: Record<string, string> = {
  Travel: "✈️",
  Books: "📚",
  Cooking: "🍳",
  Running: "🏃",
  Climbing: "🧗",
  "Board games": "🎲",
  Photography: "📷",
  Tech: "💻",
  Yoga: "🧘",
  Music: "🎵",
  Cinema: "🎬",
  Art: "🎨",
  Coffee: "☕",
  Padel: "🎾",
};

const BIRTHDAY_DATES = [
  "Tuesday, 2 March",
  "Monday, 8 March",
  "Thursday, 18 March",
  "Saturday, 27 March",
];

function hashString(value: string): number {
  let acc = 0;
  for (let i = 0; i < value.length; i += 1) {
    acc = (acc * 31 + value.charCodeAt(i)) % 997;
  }
  return acc;
}

export function getShortHouseName(fullName: string): string {
  return fullName.replace(/^Cohabs\s+/i, "").trim() || fullName;
}

export function getCityClubs(city: string): CohabsClub[] {
  const normalized = city.trim().toLowerCase();
  const cityMatches = COHABS_CLUBS.filter(
    (c) => c.city.toLowerCase() === normalized,
  );
  if (cityMatches.length > 0) {
    return cityMatches;
  }
  return COHABS_CLUBS.filter((c) => c.city === "Brussels");
}

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatBirthDayLabel(birthDate?: string | null): string | null {
  if (!birthDate) return null;
  const parts = birthDate.split("-");
  if (parts.length !== 3) return null;
  const monthIdx = Number.parseInt(parts[1], 10) - 1;
  const day = Number.parseInt(parts[2], 10);
  if (monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) return null;
  return `${day} ${MONTH_NAMES_SHORT[monthIdx]}`;
}

export function deriveHouseStats(
  houseId: string,
  houseMembers: CommunityMember[],
): CohabsHouseStats {
  const seed = hashString(houseId);
  const ages = houseMembers
    .map((m) => {
      if (!m.birthDate) return null;
      const y = Number.parseInt(m.birthDate.slice(0, 4), 10);
      return Number.isFinite(y) && y > 1950 && y < 2010 ? 2026 - y : null;
    })
    .filter((a): a is number => a !== null);
  const averageAge =
    ages.length > 0
      ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length)
      : 27 + (seed % 13);

  const distinctNationalities = new Set(
    houseMembers
      .map((m) => m.nationality.trim())
      .filter((n) => n.length > 0),
  );
  const nationalitiesCount = Math.max(
    distinctNationalities.size,
    Math.min(houseMembers.length, 6 + (seed % 7)),
  );

  const counts = new Map<string, number>();
  for (const member of houseMembers) {
    for (const interest of member.interests) {
      counts.set(interest, (counts.get(interest) ?? 0) + 1);
    }
  }
  const topInterests = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([label]) => ({
      label,
      emoji: INTEREST_EMOJI[label] ?? "✨",
    }));

  if (topInterests.length === 0) {
    topInterests.push(
      { label: "Travel", emoji: "✈️" },
      { label: "Books", emoji: "📚" },
      { label: "Cooking", emoji: "🍳" },
    );
  }

  const membersWithBday = houseMembers.filter((m) =>
    Boolean(formatBirthDayLabel(m.birthDate)),
  );
  const upcomingSource =
    membersWithBday.length >= 2 ? membersWithBday : houseMembers;
  const upcomingBirthdays = upcomingSource.slice(0, 2).map((member, index) => ({
    memberId: member.id,
    name: member.name.split(" ")[0] || member.name,
    dateLabel:
      formatBirthDayLabel(member.birthDate) ??
      BIRTHDAY_DATES[(seed + index) % BIRTHDAY_DATES.length],
    avatarInitials: member.avatarInitials,
  }));

  return {
    averageAge,
    nationalitiesCount,
    topInterests,
    upcomingBirthdays,
  };
}

export function deriveHouseTickets(houseName: string): CohabsTicketSummary[] {
  const short = getShortHouseName(houseName);
  return [
    {
      id: "tkt-24497",
      code: "#24497",
      title: "Microwave not working",
      status: "SOLVED",
      dateLabel: "1 Dec",
      handler: "Théophile",
    },
    {
      id: "tkt-24298",
      code: "#24298",
      title: `Glass collection schedule at ${short}`,
      status: "IN PROGRESS",
      dateLabel: "28 Nov",
      handler: "Théophile",
    },
  ];
}

export function computeProfileCompletionPct(member: CommunityMember): number {
  let points = 25;
  if (member.interests.length >= 2) {
    points += 20;
  }
  if (member.wantToTry.length >= 1) {
    points += 15;
  }
  if (member.availability.length >= 2) {
    points += 15;
  }
  if (member.optedInThisWeekend) {
    points += 15;
  }
  if (member.dietary !== "none" || (member.preferredTimeWindow?.length ?? 0) > 0) {
    points += 10;
  }
  return Math.min(100, points);
}
