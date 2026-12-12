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
