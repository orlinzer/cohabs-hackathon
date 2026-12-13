import type { CommunityHouse, CommunityMember } from "./community-types";

export interface LanguageOption {
  id: string;
  label: string;
  flag: string;
  popular?: boolean;
}

export interface InterestCategoryGroup {
  id: string;
  title: string;
  items: { id: string; label: string }[];
}

export interface HotspotSpot {
  id: string;
  name: string;
  category: string;
}

export interface MilestoneBadgeItem {
  id: string;
  title: string;
  requirementLabel: string;
  progressText: string;
  progressPct: number;
  icon: "explorer" | "regular" | "connector" | "anniversary" | "core" | "nomad" | "ambassador";
}

export interface MilestoneCategoryGroup {
  id: string;
  title: string;
  unlockedText: string;
  featured: MilestoneBadgeItem;
  badges: MilestoneBadgeItem[];
}

export const COHABS_LANGUAGES: LanguageOption[] = [
  { id: "English", label: "English", flag: "🇬🇧", popular: true },
  { id: "French", label: "French", flag: "🇫🇷", popular: true },
  { id: "Spanish", label: "Spanish", flag: "🇪🇸", popular: true },
  { id: "German", label: "German", flag: "🇩🇪", popular: true },
  { id: "Italian", label: "Italian", flag: "🇮🇹", popular: true },
  { id: "Dutch", label: "Dutch", flag: "🇳🇱", popular: true },
  { id: "Portuguese", label: "Portuguese", flag: "🇵🇹", popular: true },
  { id: "Arabic", label: "Arabic", flag: "🇸🇦", popular: true },
  { id: "Hindi", label: "Hindi", flag: "🇮🇳", popular: true },
  { id: "Chinese", label: "Chinese", flag: "🇨🇳", popular: true },
  { id: "Russian", label: "Russian", flag: "🇷🇺", popular: true },
  { id: "Swedish", label: "Swedish", flag: "🇸🇪", popular: true },
  { id: "Catalan", label: "Catalan", flag: "🏴", popular: true },
  { id: "Turkish", label: "Turkish", flag: "🇹🇷", popular: true },
  { id: "Japanese", label: "Japanese", flag: "🇯🇵", popular: true },
  { id: "Polish", label: "Polish", flag: "🇵🇱", popular: true },
  { id: "Greek", label: "Greek", flag: "🇬🇷", popular: true },
  { id: "Romanian", label: "Romanian", flag: "🇷🇴", popular: true },
  { id: "Finnish", label: "Finnish", flag: "🇫🇮", popular: true },
  { id: "Hungarian", label: "Hungarian", flag: "🇭🇺", popular: true },
  { id: "Danish", label: "Danish", flag: "🇩🇰" },
  { id: "Hebrew", label: "Hebrew", flag: "🇮🇱" },
  { id: "Korean", label: "Korean", flag: "🇰🇷" },
  { id: "Norwegian", label: "Norwegian", flag: "🇳🇴" },
  { id: "Ukrainian", label: "Ukrainian", flag: "🇺🇦" },
];

export const COHABS_INTEREST_CATEGORIES: InterestCategoryGroup[] = [
  {
    id: "popular",
    title: "Most popular",
    items: [
      { id: "Travel", label: "Travel ✈️" },
      { id: "Food", label: "Food 🍽️" },
      { id: "Cinema", label: "Cinema 🎬" },
      { id: "Books", label: "Books 📚" },
      { id: "Nature", label: "Nature 🌲" },
      { id: "Cooking", label: "Cooking 🍳" },
      { id: "Music", label: "Music 🎵" },
      { id: "Art", label: "Art 🎨" },
      { id: "Hiking", label: "Hiking 🥾" },
      { id: "Running", label: "Running 🏃" },
      { id: "Photography", label: "Photography 📷" },
      { id: "Coffee", label: "Coffee ☕" },
    ],
  },
  {
    id: "lifestyle",
    title: "Lifestyle & Social",
    items: [
      { id: "Board games", label: "Board games 🎲" },
      { id: "Vegetarian", label: "Vegetarian 🥕" },
      { id: "Coffee", label: "Coffee ☕" },
      { id: "Baking", label: "Baking 🥐" },
      { id: "Festivals", label: "Festivals 🎪" },
      { id: "Outdoors", label: "Outdoors 🏕️" },
    ],
  },
  {
    id: "creative",
    title: "Culture & Creative",
    items: [
      { id: "Photography", label: "Photography 📷" },
      { id: "Design", label: "Design ✏️" },
      { id: "Art", label: "Art 🎨" },
      { id: "Cinema", label: "Cinema 🎬" },
      { id: "Books", label: "Books 📚" },
      { id: "Tech", label: "Tech 💻" },
    ],
  },
  {
    id: "sports",
    title: "Move & Sports",
    items: [
      { id: "Running", label: "Running 🏃" },
      { id: "Padel", label: "Padel 🎾" },
      { id: "Climbing", label: "Climbing 🧗" },
      { id: "Yoga", label: "Yoga 🧘" },
      { id: "Cycling", label: "Cycling 🚴" },
      { id: "Football", label: "Football ⚽" },
    ],
  },
];

export const DEFAULT_HOTSPOTS: HotspotSpot[] = [
  { id: "spot-archiduc", name: "L'Archiduc", category: "Cocktail bar" },
  { id: "spot-flagey", name: "Flagey Market", category: "Market" },
  { id: "spot-forest", name: "Parc de Forest", category: "Park" },
  { id: "spot-labiche", name: "Café La Biche", category: "Bar" },
];

export const COHABS_MILESTONE_GROUPS: MilestoneCategoryGroup[] = [
  {
    id: "attended",
    title: "Events Attended",
    unlockedText: "0 of 4 badges unlocked",
    featured: {
      id: "explorer",
      title: "explorer",
      requirementLabel: "5 events attended",
      progressText: "3 of 5",
      progressPct: 60,
      icon: "explorer",
    },
    badges: [
      {
        id: "explorer",
        title: "explorer",
        requirementLabel: "3 of 5 events attended",
        progressText: "3 of 5",
        progressPct: 60,
        icon: "explorer",
      },
      {
        id: "regular",
        title: "regular",
        requirementLabel: "15 events attended",
        progressText: "3 of 15",
        progressPct: 20,
        icon: "regular",
      },
      {
        id: "familiar-face",
        title: "familiar face",
        requirementLabel: "30 events attended",
        progressText: "3 of 30",
        progressPct: 10,
        icon: "regular",
      },
      {
        id: "community-anchor",
        title: "community anchor",
        requirementLabel: "40 events attended",
        progressText: "3 of 40",
        progressPct: 8,
        icon: "explorer",
      },
    ],
  },
  {
    id: "hosted",
    title: "Events Hosted",
    unlockedText: "0 of 4 badges unlocked",
    featured: {
      id: "connector",
      title: "connector",
      requirementLabel: "5 events hosted",
      progressText: "0 of 5",
      progressPct: 0,
      icon: "connector",
    },
    badges: [
      {
        id: "connector",
        title: "connector",
        requirementLabel: "0 of 5 events hosted",
        progressText: "0 of 5",
        progressPct: 0,
        icon: "connector",
      },
      {
        id: "community-builder",
        title: "community builder",
        requirementLabel: "15 events hosted",
        progressText: "0 of 15",
        progressPct: 0,
        icon: "connector",
      },
      {
        id: "culture-architect",
        title: "culture architect",
        requirementLabel: "25 events hosted",
        progressText: "0 of 25",
        progressPct: 0,
        icon: "regular",
      },
      {
        id: "cohaps-pillar",
        title: "cohabs pillar",
        requirementLabel: "40 events hosted",
        progressText: "0 of 40",
        progressPct: 0,
        icon: "regular",
      },
    ],
  },
  {
    id: "anniversary",
    title: "Cohabs Anniversary",
    unlockedText: "0 of 9 badges unlocked",
    featured: {
      id: "1-year",
      title: "1 year",
      requirementLabel: "0 of 1 year",
      progressText: "0 of 1",
      progressPct: 0,
      icon: "anniversary",
    },
    badges: [
      { id: "1y", title: "1 year", requirementLabel: "0 of 1 year", progressText: "0 of 1", progressPct: 0, icon: "anniversary" },
      { id: "2y", title: "2 years", requirementLabel: "2 years", progressText: "0 of 2", progressPct: 0, icon: "anniversary" },
      { id: "3y", title: "3 years", requirementLabel: "3 years", progressText: "0 of 3", progressPct: 0, icon: "anniversary" },
      { id: "4y", title: "4 years", requirementLabel: "4 years", progressText: "0 of 4", progressPct: 0, icon: "anniversary" },
      { id: "5y", title: "5 years", requirementLabel: "5 years", progressText: "0 of 5", progressPct: 0, icon: "anniversary" },
      { id: "6y", title: "6 years", requirementLabel: "6 years", progressText: "0 of 6", progressPct: 0, icon: "anniversary" },
    ],
  },
  {
    id: "referrals",
    title: "Referrals",
    unlockedText: "0 of 3 badges unlocked",
    featured: {
      id: "core-member",
      title: "core member",
      requirementLabel: "0 of 1 referral",
      progressText: "0 of 1",
      progressPct: 0,
      icon: "core",
    },
    badges: [
      { id: "core-member", title: "core member", requirementLabel: "0 of 1 referral", progressText: "0 of 1", progressPct: 0, icon: "core" },
      { id: "cohabs-friend", title: "cohabs friend", requirementLabel: "5 referrals", progressText: "0 of 5", progressPct: 0, icon: "explorer" },
      { id: "cohabs-advocate", title: "cohabs advocate", requirementLabel: "10 referrals", progressText: "0 of 10", progressPct: 0, icon: "regular" },
    ],
  },
  {
    id: "city-switches",
    title: "City Switches",
    unlockedText: "0 of 2 badges unlocked",
    featured: {
      id: "urban-nomad",
      title: "urban nomad",
      requirementLabel: "0 of 1 city switch",
      progressText: "0 of 1",
      progressPct: 0,
      icon: "nomad",
    },
    badges: [
      { id: "urban-nomad", title: "urban nomad", requirementLabel: "0 of 1 city switch", progressText: "0 of 1", progressPct: 0, icon: "nomad" },
      { id: "cohabs-traveller", title: "cohabs traveller", requirementLabel: "2 city switches", progressText: "0 of 2", progressPct: 0, icon: "nomad" },
    ],
  },
  {
    id: "ambassador",
    title: "Ambassador",
    unlockedText: "0 of 2 badges unlocked",
    featured: {
      id: "house-ambassador",
      title: "house ambassador",
      requirementLabel: "House Ambassador",
      progressText: "0 of 1",
      progressPct: 0,
      icon: "ambassador",
    },
    badges: [
      { id: "house-ambassador", title: "house ambassador", requirementLabel: "House Ambassador", progressText: "0 of 1", progressPct: 0, icon: "ambassador" },
      { id: "community-ambassador", title: "community ambassador", requirementLabel: "Community Ambassador", progressText: "0 of 1", progressPct: 0, icon: "ambassador" },
    ],
  },
];

export const TOTAL_MILESTONE_BADGES = 24;

export interface FeedbackPromptItem {
  id: string;
  question: string;
  detail?: string;
  dateLabel: string;
  defaultStatus: "pending" | "answered";
  defaultRating?: 1 | 2 | 3 | 4 | 5;
}

export const COHABS_FEEDBACK_ITEMS: FeedbackPromptItem[] = [
  {
    id: "fb_inc_1",
    question: "Are you happy with your last incident resolution?",
    detail: "Correct check-in inventory photos for room 4",
    dateLabel: "8 Dec 2026",
    defaultStatus: "pending",
  },
  {
    id: "fb_inc_2",
    question: "Are you happy with your last incident resolution?",
    dateLabel: "4 Dec 2026",
    defaultStatus: "pending",
  },
  {
    id: "fb_movein_1",
    question: "How smooth was your Cohabs welcome & house key handover?",
    detail: "Welcome pack & door access setup",
    dateLabel: "25 Oct 2026",
    defaultStatus: "answered",
    defaultRating: 5,
  },
];

const HOUSE_STREET_ADDRESS_MAP: Record<string, string> = {
  "chatelain-50": "Rue Paul Emile Janson 50, Ixelles 1050, Brussels",
  "flagey-10": "Place Eugène Flagey 10, Ixelles 1050, Brussels",
  "jourdan-20": "Place Jourdan 20, Etterbeek 1040, Brussels",
  "ambiorix-37": "Square Ambiorix 37, Brussels 1000, Brussels",
  "botanique-247": "Rue Royale 247, Schaerbeek 1030, Brussels",
  "parvis-16": "Parvis de Saint-Gilles 16, Saint-Gilles 1060, Brussels",
};

export interface HouseStayMockDetails {
  houseShort: string;
  roomLabel: string;
  address: string;
  moveInDate: string;
  moveOutDate: string;
  nextDueDate: string;
  amountOwingEur: number;
  paymentMethod: string;
}

export function getHouseStayMockDetails(
  house: Pick<CommunityHouse, "id" | "name" | "neighborhood" | "city" | "avgRentEur">,
  member: Pick<CommunityMember, "room" | "moveInDate" | "moveOutDate">,
): HouseStayMockDetails {
  const houseShort = house.name.replace(/^Cohabs\s+/i, "").trim() || house.name;
  const rawRoom = (member.room || "Room 4").trim();
  const roomNumMatch = rawRoom.match(/(\d+)/);
  const roomLabel = roomNumMatch ? `Room # ${roomNumMatch[1]}` : rawRoom;
  const address =
    HOUSE_STREET_ADDRESS_MAP[house.id] ?? `${house.neighborhood}, ${house.city}`;

  return {
    houseShort,
    roomLabel,
    address,
    moveInDate: "Oct 24, 2026",
    moveOutDate: "Nov 25, 2027",
    nextDueDate: "Jan 2, 2027",
    amountOwingEur: house.avgRentEur ? Math.round(house.avgRentEur) : 1644,
    paymentMethod: "Bank transfer",
  };
}

export interface CohabsAppNotificationItem {
  id: string;
  kind: "post" | "event" | "reminder";
  heading: string;
  dateShort: string;
  body: string;
  eventTitle?: string;
  eventWhen?: string;
  eventArtwork?: "book" | "company";
}

export const COHABS_APP_NOTIFICATIONS: CohabsAppNotificationItem[] = [
  {
    id: "cn_1",
    kind: "post",
    heading: "New Community Post",
    dateShort: "09/12",
    body: "Fun Things to Do in December : Kanal",
  },
  {
    id: "cn_2",
    kind: "event",
    heading: "Event announcement",
    dateShort: "07/12",
    body: "Cohabs announced an event:",
    eventTitle: "The Book Club: Redefining Home",
    eventWhen: "Thu · 17 Dec · 7:00 PM",
    eventArtwork: "book",
  },
  {
    id: "cn_3",
    kind: "event",
    heading: "Event announcement",
    dateShort: "07/12",
    body: "Cohabs announced an event:",
    eventTitle: "In Good Company: the December Edition!",
    eventWhen: "Tue · 1 Dec · 11:01 AM",
    eventArtwork: "company",
  },
  {
    id: "cn_4",
    kind: "reminder",
    heading: "Community Post reminder",
    dateShort: "06/12",
    body: "The First Cohabs Hackathon is coming !!",
  },
  {
    id: "cn_5",
    kind: "reminder",
    heading: "Community Post reminder",
    dateShort: "06/12",
    body: "24 hours. Prizes worth a couple hundred euros. Who's taking them home?",
  },
  {
    id: "cn_6",
    kind: "reminder",
    heading: "Community Post reminder",
    dateShort: "04/12",
    body: "DECEMBER IS BETTER IN GOOD COMPANY! ✨",
  },
];

export const ALFRED_PROMPT_ROWS: string[][] = [
  [
    "Which events am I attending?",
    "What events are coming up?",
    "What's happening in my house?",
  ],
  [
    "Which clubs can I join?",
    "Which clubs am I already in?",
    "House rules & cleaning day",
  ],
  [
    "Who lives in my house?",
    "What perks can I use?",
    "Report a house incident",
  ],
];

export interface CohabsChatMessage {
  id: string;
  senderName: string;
  isSelf?: boolean;
  timeLabel: string;
  dateGroup?: string;
  body: string;
}

export type CohabsChatAvatarKind =
  | "hackathon"
  | "language"
  | "run-club"
  | "house-outline"
  | "art"
  | "santa"
  | "raclette-collage"
  | "alfred"
  | "member";

export interface CohabsChatThread {
  id: string;
  category: "Events" | "Clubs" | "House" | "Tickets" | "Members";
  inAllTab: boolean;
  title: string;
  preview: string;
  dateLabel: string;
  avatarKind: CohabsChatAvatarKind;
  memberInitials?: string;
  messages: CohabsChatMessage[];
}

export function buildCohabsChatThreads({
  houseShort,
  housemateNames = [],
}: {
  houseShort: string;
  housemateNames?: string[];
}): CohabsChatThread[] {
  const cleanNames = housemateNames
    .map((n) => n.trim())
    .filter(Boolean);
  const pairLabel =
    cleanNames.length >= 2
      ? `${cleanNames[0]} and ${cleanNames[1]}`
      : "Airin Rezgi and Maher Bsaibes";

  return [
    {
      id: "thread-hackathon",
      category: "Events",
      inAllTab: true,
      title: "Cohabs Hackathon",
      preview: "Hey everyone! Just a quick reminder for this Friday...",
      dateLabel: "Tue",
      avatarKind: "hackathon",
      messages: [
        {
          id: "hack-1",
          senderName: "Théo Milox",
          timeLabel: "5:03 PM",
          body: "Sign-ups now close on Sunday 7 December: https://tally.so/r/WJRgJR\n\nLet's build something great together 🚀",
        },
        {
          id: "hack-2",
          senderName: "Théo Milox",
          dateGroup: "12/02/2026",
          timeLabel: "2:32 PM",
          body: "Hello Guys, don't forget to submit you registration form in order to participate to the Hackathon !!",
        },
        {
          id: "hack-3",
          senderName: "Théo Milox",
          dateGroup: "Tuesday",
          timeLabel: "4:05 PM",
          body: "Hey everyone! Just a quick reminder for this Friday's hackathon 🙌\n\n📍 Cohabs office, Avenue Louise 222, Ixelles\n🕐 Friday 11 Dec, 18:00 → Saturday 12 Dec, 18:00\n\nBring your laptop and charger, your paid AI tool (if you have one), Docker installed if you're coding, and whatever you need for the night. Food and drinks are on us.\n\nFeel free to drop any questions here. See you Friday!",
        },
      ],
    },
    {
      id: "thread-lang",
      category: "Clubs",
      inAllTab: true,
      title: "Language Exchange Club 🌍",
      preview: "🌍 New week, new languages: the Language Exch...",
      dateLabel: "25 Nov",
      avatarKind: "language",
      messages: [
        {
          id: "lang-1",
          senderName: "Clara Peeters",
          dateGroup: "18 Nov",
          timeLabel: "6:15 PM",
          body: "Welcome to everyone joining from Ixelles & Etterbeek! Drop the languages you'd like to practise this month 👇",
        },
        {
          id: "lang-2",
          senderName: "Lucas Rossi",
          dateGroup: "25 Nov",
          timeLabel: "11:40 AM",
          body: "🌍 New week, new languages: the Language Exchange Thursday is moving to Café La Biche from 19:30. FR / EN / ES / IT tables ready!",
        },
      ],
    },
    {
      id: "thread-run",
      category: "Clubs",
      inAllTab: true,
      title: "Cohabs Run Club",
      preview: "hey guys for the ones that still didn't join here is ou...",
      dateLabel: "2 Nov",
      avatarKind: "run-club",
      messages: [
        {
          id: "run-1",
          senderName: "Victor Hugo",
          dateGroup: "28 Oct",
          timeLabel: "8:10 AM",
          body: "Easy 5K loop around Bois de la Cambre every Wednesday 07:30 — all paces welcome, coffee after at Café La Biche!",
        },
        {
          id: "run-2",
          senderName: "Victor Hugo",
          dateGroup: "2 Nov",
          timeLabel: "5:45 PM",
          body: "hey guys for the ones that still didn't join here is our Strava club & Sunday social 7K route ✨",
        },
      ],
    },
    {
      id: "thread-house",
      category: "House",
      inAllTab: true,
      title: houseShort,
      preview: `${pairLabel} have joined the gro...`,
      dateLabel: "21 Oct",
      avatarKind: "house-outline",
      messages: [
        {
          id: "house-1",
          senderName: "Cohabs Community",
          dateGroup: "21 Oct",
          timeLabel: "10:15 AM",
          body: `${pairLabel} have joined the group. Say hi and welcome them to ${houseShort}!`,
        },
        {
          id: "house-2",
          senderName: cleanNames[0] ?? "Airin Rezgi",
          timeLabel: "10:28 AM",
          body: `Hey everyone! Happy to be in ${houseShort} — always down for a mid-week house dinner or coffee ☕`,
        },
      ],
    },
    {
      id: "thread-art",
      category: "Events",
      inAllTab: false,
      title: "Friday Art Club",
      preview: "",
      dateLabel: "",
      avatarKind: "art",
      messages: [
        {
          id: "art-1",
          senderName: "Cohabs Events",
          dateGroup: "Friday",
          timeLabel: "3:15 PM",
          body: "Acrylics, sketching, and aperitivo in the common dining room — bring your playlist ideas for Friday evening 🎨",
        },
      ],
    },
    {
      id: "thread-santa",
      category: "Events",
      inAllTab: false,
      title: "Secret Santa Dinner 🎅🎄",
      preview: "",
      dateLabel: "",
      avatarKind: "santa",
      messages: [
        {
          id: "santa-1",
          senderName: "Cohabs Community",
          dateGroup: "December",
          timeLabel: "6:00 PM",
          body: "Gift draw is live! Budget suggestion is €15 max — let us know any dietary notes before we finalize the table 🎅🎄",
        },
      ],
    },
    {
      id: "thread-raclette",
      category: "Events",
      inAllTab: false,
      title: "Soirée Raclette 🧀",
      preview: "",
      dateLabel: "",
      avatarKind: "raclette-collage",
      messages: [
        {
          id: "rac-1",
          senderName: "Camille Laurent",
          dateGroup: "Last week",
          timeLabel: "7:20 PM",
          body: "Raclette grills are ready! Bringing cornichons, baby potatoes, and vegetarian cheese options for the whole crew 🧀",
        },
      ],
    },
  ];
}
