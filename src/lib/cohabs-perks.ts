import type {
  AvailabilitySlot,
  CohabsCategory,
  CommunityMember,
} from "./community-types";

export type PerkFilterGroup =
  | "All"
  | "For You"
  | "Food & Drinks"
  | "Sport"
  | "Entertainment"
  | "Culture & Bars"
  | "Mobility & Utility";

export type PerkHeroTheme =
  | "gym"
  | "butter"
  | "buddy"
  | "cans"
  | "comic"
  | "rolls"
  | "darts"
  | "pasteis"
  | "tacos"
  | "market"
  | "brewery"
  | "concert"
  | "boards"
  | "olive"
  | "kebab"
  | "arcade"
  | "matcha"
  | "bike"
  | "tanto"
  | "padel"
  | "unusual"
  | "cafe";

export interface PerkMeetupTemplate {
  title: string;
  activityTag: string;
  cohabsCategory: CohabsCategory;
  description: string;
  timeSlot: AvailabilitySlot;
  scheduledLabel: string;
  location: string;
  minParticipants: number;
  maxParticipants: number;
  matchingInterests: string[];
  matchingWantToTry: string[];
}

export interface CohabsPerkRecord {
  id: string;
  name: string;
  category: string;
  filterGroup: Exclude<PerkFilterGroup, "All" | "For You">;
  city: string;
  offerHeadline: string;
  listSummary: string;
  description: string;
  offerTerms: string[];
  promoCode?: string;
  websiteUrl: string;
  logoMark: string;
  logoBgHex: string;
  logoTextHex: string;
  heroTheme: PerkHeroTheme;
  suggestedMeetup: PerkMeetupTemplate;
}

export interface PerkRecommendation {
  perk: CohabsPerkRecord;
  score: number;
  reasons: string[];
}

export const PERK_FILTER_GROUPS: PerkFilterGroup[] = [
  "All",
  "For You",
  "Food & Drinks",
  "Sport",
  "Entertainment",
  "Culture & Bars",
  "Mobility & Utility",
];

export const COHABS_PERKS_CATALOG: CohabsPerkRecord[] = [
  {
    id: "animo-studios",
    name: "Animo - The Social Wellness & Performance Club™",
    category: "Sport",
    filterGroup: "Sport",
    city: "Brussels",
    offerHeadline: "Get 70€ off your first month's membership",
    listSummary: "Get 70€ off your first month's membership",
    description:
      "The Social Wellness & Performance Club™ of Animo is a premium fitness and wellness location. It has a large open gym, qualitative fitness classes, spa and recovery areas, sauna / wellness facilities, lounge and social spaces.",
    offerTerms: [
      "Book your studio visit on the website and go visit it first",
      "If you want to try it out, you should buy a discovery pass (70€) first",
      "If you want to stay with Animo Cinquantenaire and start a membership, 70€ will be deducted from your first month and guest passes will be given depending on the length of your membership",
      "Show your Cohabs profile at the counter",
    ],
    websiteUrl: "https://www.animostudios.com",
    logoMark: "A",
    logoBgHex: "#2F3840",
    logoTextHex: "#FFFFFF",
    heroTheme: "gym",
    suggestedMeetup: {
      title: "Animo Studios Class & Sauna Recovery Session",
      activityTag: "Running",
      cohabsCategory: "Move",
      description:
        "Group discovery workout + sauna recovery at Animo Cinquantenaire. Use the Cohabs €70 off first-month discovery perk together!",
      timeSlot: "sat_morn",
      scheduledLabel: "Sat 10:00",
      location: "Animo Cinquantenaire, Brussels",
      minParticipants: 2,
      maxParticipants: 5,
      matchingInterests: ["Running", "Yoga", "Climbing"],
      matchingWantToTry: ["Run Club 5K"],
    },
  },
  {
    id: "bar-and-beurre",
    name: "Bar & Beurre",
    category: "Food & drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "10% on the order",
    listSummary: "10% on the order",
    description:
      "Bar et Beurre is one of Saint-Gilles' most charming new spots. With its minimalist concept, warm atmosphere, and focus on quality ingredients, the venue offers a relaxed setting where guests can enjoy artisanal wines, craft beers, and homemade bites that put butter centre stage.",
    offerTerms: [
      "Show your Cohabs profile to get 10% off your bill",
      "Valid for dine-in drinks, natural wines, and sharing butter plates",
    ],
    websiteUrl: "https://www.barbeurre.be",
    logoMark: "B&B",
    logoBgHex: "#F4EFE7",
    logoTextHex: "#5D4232",
    heroTheme: "butter",
    suggestedMeetup: {
      title: "Natural Wine & Artisanal Butter Tasting at Bar & Beurre",
      activityTag: "Cooking",
      cohabsCategory: "Connect",
      description:
        "Cozy Saint-Gilles evening with artisanal compounded butters, natural wines & 10% off the bill via Cohabs Perks.",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 19:30",
      location: "Bar & Beurre, Saint-Gilles",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Travel", "Coffee"],
      matchingWantToTry: ["Sourdough Baking"],
    },
  },
  {
    id: "buddy",
    name: "BUDDY",
    category: "Healthy Energy Drink",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "15% OFF all BUDDY products",
    listSummary:
      "Simply use the promo code COHABS and enjoy 15% off all products available on their website.",
    description:
      "BUDDY is a Belgian brand created by three brothers with a mission to create healthier functional drinks. From natural energy drinks to hydration and electrolyte products, BUDDY focuses on better ingredients, transparency and effective formulas, without unnecessary additives. Whether you need an energy boost or a hydration boost, BUDDY offers functional drinks designed to fit your everyday lifestyle.",
    offerTerms: [
      "15% discount on all BUDDY products.",
      "Use promo code COHABS at checkout when placing your order online.",
      "Valid on all products available on the BUDDY website.",
    ],
    promoCode: "COHABS",
    websiteUrl: "https://www.buddydrinks.be",
    logoMark: "BUDDY",
    logoBgHex: "#FFFFFF",
    logoTextHex: "#E11D48",
    heroTheme: "buddy",
    suggestedMeetup: {
      title: "5K Bois de la Cambre Run + BUDDY Hydration",
      activityTag: "Running",
      cohabsCategory: "Move",
      description:
        "Easy social 5K loop followed by chilled BUDDY electrolyte drinks (15% off with code COHABS).",
      timeSlot: "sat_morn",
      scheduledLabel: "Sat 10:00",
      location: "Abbaye de la Cambre Gate",
      minParticipants: 2,
      maxParticipants: 6,
      matchingInterests: ["Running", "Padel", "Yoga"],
      matchingWantToTry: ["Run Club 5K"],
    },
  },
  {
    id: "chouette-canette",
    name: "Chouette canette",
    category: "Food & Drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "Order a pack of 12 of any of the 2 sorts for 22€ instead of 29€!",
    listSummary:
      "Order a pack of 12 organic sparkling drinks for 22€ instead of 29€!",
    description:
      "Chouette Canette is a Belgian drink brand known for its refreshing organic sparkling beverages that many of you have probably already tried during our events! Organic Sparkling Maté: Their flagship drink made with organic yerba maté, smoked black tea, rooibos, lemon juice, and a touch of cane sugar. Apple Sparkling drink: A non-alcoholic apple-based sparkling drink inspired by cider, with a touch of rosemary.",
    offerTerms: [
      "Order a pack of 12 of any of the 2 sorts (Sparkling Maté or Apple Rosemary) for 22€ instead of 29€.",
      "Use promo code COHABS22 at checkout on the Chouette Canette webshop.",
      "Free Brussels delivery when ordering 2+ packs together with housemates.",
    ],
    promoCode: "COHABS22",
    websiteUrl: "https://www.chouettecanette.be",
    logoMark: "CC",
    logoBgHex: "#FFFFFF",
    logoTextHex: "#141413",
    heroTheme: "cans",
    suggestedMeetup: {
      title: "House Board Games + Chouette Canette Blind Tasting",
      activityTag: "Board games",
      cohabsCategory: "Connect",
      description:
        "Split a €22 pack of organic Sparkling Maté & Apple cans (COHABS22) for house game night!",
      timeSlot: "sat_eve",
      scheduledLabel: "Sat 20:00",
      location: "House Living Room",
      minParticipants: 3,
      maxParticipants: 8,
      matchingInterests: ["Board games", "Music", "Cooking"],
      matchingWantToTry: ["Board Game Strategy"],
    },
  },
  {
    id: "comic-sans",
    name: "Comic Sans",
    category: "Bars & Nightlife",
    filterGroup: "Culture & Bars",
    city: "Brussels",
    offerHeadline: "10% off for Cohabs members",
    listSummary: "10% off drinks & games at Brussels' comic-themed social bar.",
    description:
      "Looking for a fun spot to grab a drink, play some games and hang out with friends? Comic Sans is a laid-back Brussels bar with a lively atmosphere, great for a casual night out with the Cohabs community — where good drinks, retro arcade machines, and a relaxed vibe come together.",
    offerTerms: [
      "10% off for Cohabs members on drinks ordered at the bar",
      "Show your active Cohabs profile before paying",
      "Free access to house arcade & board game tables for Cohabs groups",
    ],
    websiteUrl: "https://www.comicsans.bar",
    logoMark: "COMIC",
    logoBgHex: "#2F66B8",
    logoTextHex: "#F5D033",
    heroTheme: "comic",
    suggestedMeetup: {
      title: "Retro Arcade & Cocktail Night at Comic Sans",
      activityTag: "Board games",
      cohabsCategory: "Connect",
      description:
        "Challenge housemates to pinball & arcade classics with 10% off drinks as Cohabs members.",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 20:00",
      location: "Comic Sans, Place Fernand Cocq",
      minParticipants: 3,
      maxParticipants: 7,
      matchingInterests: ["Board games", "Cinema", "Tech"],
      matchingWantToTry: ["Board Game Strategy"],
    },
  },
  {
    id: "cups-and-rolls",
    name: "Cups & Rolls",
    category: "Food & drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "10% on the order",
    listSummary: "10% off warm freshly baked cinnamon rolls & specialty coffee.",
    description:
      "Cups & Rolls is a specialty bakery focused on cinnamon rolls which also serves delicious hot and iced drinks including matcha lattes and specialty coffee. It has built a strong reputation for doing one thing exceptionally well: serving soft, freshly and daily baked rolls.",
    offerTerms: [
      "Show your Cohabs profile at the counter to get 10% off",
      "Applies to all cinnamon rolls, specialty coffees, and iced matcha drinks",
    ],
    websiteUrl: "https://www.cupsandrolls.be",
    logoMark: "C&R",
    logoBgHex: "#1E3A2F",
    logoTextHex: "#FAF8F5",
    heroTheme: "rolls",
    suggestedMeetup: {
      title: "Sunday Morning Cinnamon Rolls & Matcha Walk",
      activityTag: "Coffee",
      cohabsCategory: "Connect",
      description:
        "Slow Sunday stroll to Cups & Rolls for warm cardamom/pistachio rolls and 10% Cohabs discount.",
      timeSlot: "sun_morn",
      scheduledLabel: "Sun 10:30",
      location: "Cups & Rolls, Brussels",
      minParticipants: 2,
      maxParticipants: 5,
      matchingInterests: ["Coffee", "Books", "Travel"],
      matchingWantToTry: ["Language Exchange"],
    },
  },
  {
    id: "darts",
    name: "Darts",
    category: "Entertainment",
    filterGroup: "Entertainment",
    city: "Brussels",
    offerHeadline: "10% off anytime + midweek & Sunday interactive lane deals",
    listSummary: "Exclusive Cohabs discounts when booking interactive darts online.",
    description:
      "Enjoy a fun night out with friends or fellow Cohabs members at Darts Brussels! Darts is a friendly establishment where you can play interactive social darts in groups in a welcoming environment, order food and drinks to your lane, and receive photos and videos of your best throws afterwards.",
    offerTerms: [
      "10% off anytime: use promo code COHABS10 when booking lanes online",
      "20% off Sunday to Wednesday bookings for Cohabs groups of 4+",
      "Show your Cohabs profile upon arrival to unlock welcome fries for the table",
    ],
    promoCode: "COHABS10",
    websiteUrl: "https://www.dartsbrussels.be",
    logoMark: "darts",
    logoBgHex: "#8F1D1D",
    logoTextHex: "#FFFFFF",
    heroTheme: "darts",
    suggestedMeetup: {
      title: "Interactive Darts Doubles Night (20% Midweek Perk)",
      activityTag: "Board games",
      cohabsCategory: "Connect",
      description:
        "Book an interactive lane at Darts Brussels using code COHABS10 with fellow houses in the neighborhood.",
      timeSlot: "weekday_eve",
      scheduledLabel: "Wed 19:30",
      location: "Darts Brussels Centre",
      minParticipants: 4,
      maxParticipants: 8,
      matchingInterests: ["Board games", "Padel", "Tech"],
      matchingWantToTry: ["Board Game Strategy"],
    },
  },
  {
    id: "forcado",
    name: "Forcado",
    category: "Food & drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "3 types of offers — Roommate box: 5 Pasteis for the price of 4",
    listSummary: "5 classic Pasteis de Nata for the price of 4 for roommates.",
    description:
      "Forcado Pastelaria is a well-known Portuguese pastry shop and café specializing in Pasteis de Nata, a famous Portuguese custard tart. Started by Joaquim Braz de Oliveira in 1982 as 'Le Petit Forcado', it brings authentic Portuguese custard tarts, bolos, and espresso together in Saint-Gilles.",
    offerTerms: [
      "Roommate offer: 5 classic Pasteis de Nata for the price of 4 (€4.50 to go / €5 to eat in per box deal)",
      "Second offer: Free espresso on weekday mornings before 10:30 when buying 2 tarts",
      "Third offer: 10% off weekend sharing boxes — show your Cohabs profile at the counter",
    ],
    websiteUrl: "https://www.forcado.be",
    logoMark: "1982",
    logoBgHex: "#FFFFFF",
    logoTextHex: "#2F528F",
    heroTheme: "pasteis",
    suggestedMeetup: {
      title: "Forcado Pasteis de Nata Box & Espresso Catch-Up",
      activityTag: "Coffee",
      cohabsCategory: "Connect",
      description:
        "Grab the Roommate 5-for-4 Pasteis de Nata box in Saint-Gilles and bring a box back to share!",
      timeSlot: "sat_aft",
      scheduledLabel: "Sat 15:00",
      location: "Forcado Pastelaria, Chaussée de Charleroi",
      minParticipants: 2,
      maxParticipants: 5,
      matchingInterests: ["Coffee", "Cooking", "Photography"],
      matchingWantToTry: ["Film Photography"],
    },
  },
  {
    id: "gringo",
    name: "Gringo",
    category: "Food & drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "Get a free drink when buying a menu",
    listSummary: "Free drink with any taco menu at Mexico City taqueria Gringo.",
    description:
      "Gringo is a modern taqueria-style spot inspired by Mexico City street food. Their focus is on fresh, handmade tacos (al pastor, beef, chicken, veggie options), homemade salsas and toppings, sides like smashed potatoes ('papitas'), and craft drinks all in a lively setting.",
    offerTerms: [
      "Get a free drink when buying a menu (does not apply to cocktails; offer is not valid on Tuesdays)",
      "Show your Cohabs profile at the counter to redeem",
    ],
    websiteUrl: "https://www.gringotaqueria.be",
    logoMark: "GRINGO",
    logoBgHex: "#E1251B",
    logoTextHex: "#FFFFFF",
    heroTheme: "tacos",
    suggestedMeetup: {
      title: "Friday Tacos & Papitas Supper at Gringo",
      activityTag: "Cooking",
      cohabsCategory: "Connect",
      description:
        "Al pastor & veggie tacos with free soft drinks on every menu for Cohabs members.",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 19:30",
      location: "Gringo Taqueria, Ixelles",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Travel", "Music"],
      matchingWantToTry: ["Language Exchange"],
    },
  },
  {
    id: "happy-hours-market",
    name: "Happy hours market",
    category: "Food",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "€5 off from €10 spent (cohabs5) · 10% off next 3 orders (cohabs-10)",
    listSummary: "Anti-waste groceries up to 70% off + €5 Cohabs welcome credit.",
    description:
      "Every day in Belgium, hundreds of tons of food end up in the trash. At Happy Hours Market, they give products a second life at prices reduced by up to 70%. Save on fresh organic produce, drinks, and household staples while cutting down food waste across Brussels.",
    offerTerms: [
      "Save €5 on €10+ spent with code cohabs5 (valid on your 1st order)",
      "Save 10% on your next 3 orders with code cohabs-10",
      "Pick up together from neighborhood yellow Happy Hours Market hubs between 17:00 and 20:00",
    ],
    promoCode: "cohabs5",
    websiteUrl: "https://www.happyhours.be",
    logoMark: "HHM",
    logoBgHex: "#F2C92E",
    logoTextHex: "#141413",
    heroTheme: "market",
    suggestedMeetup: {
      title: "Zero-Waste House Dinner (Happy Hours Market Cook-Off)",
      activityTag: "Cooking",
      cohabsCategory: "Create",
      description:
        "Rescue surprise organic veggies with code cohabs5 (€5 off) and turn them into a Sunday family-style house feast.",
      timeSlot: "sun_eve",
      scheduledLabel: "Sun 18:30",
      location: "House Kitchen",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Art", "Travel"],
      matchingWantToTry: ["Sourdough Baking"],
    },
  },
  {
    id: "la-source-beer-co",
    name: "La Source Beer Co",
    category: "Food & Drinks",
    filterGroup: "Culture & Bars",
    city: "Brussels",
    offerHeadline: "10% off taproom flights & drafts + brewery tour priority",
    listSummary: "Brussels craft brewery & relaxed pallet-lounge taproom perk.",
    description:
      "Discover La Source Beer Co., a Brussels-based craft beer brewery and bar offering an ever-rotating selection of fresh IPAs, sours, and lagers in a relaxed industrial-greenhouse taproom. Ideal for meeting housemates over local Belgian hops.",
    offerTerms: [
      "Show your Cohabs profile at the taproom bar for 10% off all draft pours & tasting flights",
      "Complimentary pretzels for pre-booked Cohabs groups of 5+ on Thursday–Saturday evenings",
    ],
    websiteUrl: "https://www.lasourcebeer.be",
    logoMark: "LS",
    logoBgHex: "#1F2421",
    logoTextHex: "#FAF8F5",
    heroTheme: "brewery",
    suggestedMeetup: {
      title: "Craft Beer Tasting Flight at La Source Taproom",
      activityTag: "Music",
      cohabsCategory: "Connect",
      description:
        "Cross-house evening sampling local Brussels micro-brews with 10% off flights for Cohabs residents.",
      timeSlot: "sat_eve",
      scheduledLabel: "Sat 20:00",
      location: "La Source Beer Co, Tour & Taxis",
      minParticipants: 3,
      maxParticipants: 7,
      matchingInterests: ["Music", "Travel", "Board games"],
      matchingWantToTry: ["Jazz Jam"],
    },
  },
  {
    id: "la-tricoterie",
    name: "La Tricoterie - Fabrique de Liens",
    category: "Culture & Events",
    filterGroup: "Culture & Bars",
    city: "Brussels",
    offerHeadline: "50% off La Tricoterie's cultural events",
    listSummary: "50% off concerts, theatre & cultural nights in Saint-Gilles.",
    description:
      "La Tricoterie – Fabrique de Liens is a 1,800 m² cultural and event venue founded in 2010 by citizens who wanted to create a unique space centred around culture, bringing people together and sustainability. Located in the heart of Saint-Gilles, it offers concerts, theatre performances, brunches, and locally sourced artisanal cuisine.",
    offerTerms: [
      "Enjoy 50% off La Tricoterie's cultural events with promo code COHABS50",
      "Valid across live concerts, theatre improv nights, and cinema screenings",
      "Bring your Cohabs profile along with your e-ticket at the door",
    ],
    promoCode: "COHABS50",
    websiteUrl: "https://www.tricoterie.be",
    logoMark: "LT",
    logoBgHex: "#4E2A4F",
    logoTextHex: "#FAF8F5",
    heroTheme: "concert",
    suggestedMeetup: {
      title: "50% Off Concert & Theatre Crew at La Tricoterie",
      activityTag: "Cinema",
      cohabsCategory: "Create",
      description:
        "Half-price tickets (code COHABS50) for concerts and Saint-Gilles cultural nights with neighbors.",
      timeSlot: "sat_eve",
      scheduledLabel: "Sat 20:00",
      location: "La Tricoterie, Saint-Gilles",
      minParticipants: 2,
      maxParticipants: 6,
      matchingInterests: ["Cinema", "Music", "Art", "Books"],
      matchingWantToTry: ["Jazz Jam"],
    },
  },
  {
    id: "le-17-45",
    name: "Le 17.45 - Planches à composer",
    category: "Food & Drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "Get a free shot when you purchase a €25 sharing board for 2 people",
    listSummary: "Build your custom cheese & charcuterie board + complimentary shot.",
    description:
      "17.45 is a lively Brussels spot where good food, drinks, and a relaxed atmosphere come together. Build-your-own artisanal cheese, charcuterie, and veggie sharing boards paired with great wine — perfect for a midweek catch-up in a welcoming setting.",
    offerTerms: [
      "Enjoy a complimentary shot per person when you purchase a €25 sharing board for 2 people",
      "Show your Cohabs profile before ordering",
    ],
    websiteUrl: "https://www.le1745.fr",
    logoMark: "17.45",
    logoBgHex: "#FFFFFF",
    logoTextHex: "#141413",
    heroTheme: "boards",
    suggestedMeetup: {
      title: "Custom Cheese & Wine Boards Night at Le 17.45",
      activityTag: "Cooking",
      cohabsCategory: "Connect",
      description:
        "Pair up on custom €25 sharing boards and unlock the free Cohabs shot together.",
      timeSlot: "weekday_eve",
      scheduledLabel: "Thu 19:00",
      location: "Le 17.45, Ixelles",
      minParticipants: 2,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Travel", "Coffee"],
      matchingWantToTry: ["Language Exchange"],
    },
  },
  {
    id: "olive-oil-from-the-sea",
    name: "Olive oil from the sea",
    category: "Utility",
    filterGroup: "Mobility & Utility",
    city: "All Cities",
    offerHeadline: "Get a 15% discount on your order",
    listSummary: "15% off extra virgin Aegean olive oil (code COHABS15).",
    description:
      "Olive Oil from the Sea is the brand of the extra virgin olive oil you receive every month in Cohabs houses. Sourcing single-estate olives from Lesvos Island (Aegean Sea, Greece), they craft vibrant organic oil rooted in biodiversity — with a special member rate whenever you want a bottle for yourself.",
    offerTerms: [
      "Get a 15% discount on your online order with the code COHABS15",
      "Valid on 500ml bottles and multi-bottle gift tins",
    ],
    promoCode: "COHABS15",
    websiteUrl: "https://www.oliveoilfromthesea.com",
    logoMark: "OO",
    logoBgHex: "#C9AD38",
    logoTextHex: "#141413",
    heroTheme: "olive",
    suggestedMeetup: {
      title: "Aegean Mezzes & Warm Focaccia Baking Night",
      activityTag: "Cooking",
      cohabsCategory: "Create",
      description:
        "Put our house bottle of Olive Oil from the Sea (15% off via COHABS15) to work with rosemary focaccia & dips.",
      timeSlot: "sun_eve",
      scheduledLabel: "Sun 18:30",
      location: "House Kitchen",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Art"],
      matchingWantToTry: ["Sourdough Baking"],
    },
  },
  {
    id: "paname-kebab",
    name: "Paname Kebab",
    category: "Food",
    filterGroup: "Food & Drinks",
    city: "Paris",
    offerHeadline: "Get FREE fries when you buy a kebab",
    listSummary: "Berlin-style kebabs with free crispy fries for Cohabs members.",
    description:
      "Paname Kebab is a cozy spot in Paris serving delicious Berlin-style kebabs made with fresh marinated ingredients, homemade herb & garlic sauces, and locally baked artisan bread.",
    offerTerms: [
      "Buy any kebab (classic or veggie) and get FREE FRIES",
      "Show your Cohabs profile at the counter to benefit from the offer",
    ],
    websiteUrl: "https://www.panamekebab.be",
    logoMark: "PK",
    logoBgHex: "#2C2B29",
    logoTextHex: "#F5F2EB",
    heroTheme: "kebab",
    suggestedMeetup: {
      title: "Casual Berlin Kebab & Free Fries Run at Paname",
      activityTag: "Cooking",
      cohabsCategory: "Connect",
      description:
        "No-prep weeknight dinner out — Berlin-style kebabs + free Cohabs fries with housemates.",
      timeSlot: "weekday_eve",
      scheduledLabel: "Wed 16 Dec · 19:00",
      location: "Paname Kebab, Paris",
      minParticipants: 2,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Cinema", "Tech"],
      matchingWantToTry: ["Board Game Strategy"],
    },
  },
  {
    id: "share-and-fun",
    name: "Share & Fun",
    category: "Activities & Entertainment",
    filterGroup: "Entertainment",
    city: "Brussels",
    offerHeadline: "15% off mini-golf, karaoke, shuffleboard & interactive quiz",
    listSummary: "650 m² arcade, mini-golf & karaoke hub with Cohabs group perk.",
    description:
      "Share & Fun is a 650 m² entertainment venue in the heart of Brussels combining a restaurant, cocktail bar and interactive gaming experiences. From interactive mini-golf and arcade games to private karaoke boxes, shuffleboard and blind tests, there is something for every house night out.",
    offerTerms: [
      "15% off activity bookings with promo code COHABS15 (min 3 guests)",
      "Show your Cohabs profile at reception for 1 free welcome shooter per karaoke group",
    ],
    promoCode: "COHABS15",
    websiteUrl: "https://www.shareandfun.be",
    logoMark: "S&F",
    logoBgHex: "#D95F28",
    logoTextHex: "#FFFFFF",
    heroTheme: "arcade",
    suggestedMeetup: {
      title: "Mini-Golf, Karaoke & Blind Test Crew at Share & Fun",
      activityTag: "Board games",
      cohabsCategory: "Connect",
      description:
        "Mixed-house Saturday crew for interactive mini-golf, karaoke & blind tests (15% off with COHABS15).",
      timeSlot: "sat_eve",
      scheduledLabel: "Sat 20:00",
      location: "Share & Fun, Brussels Centre",
      minParticipants: 4,
      maxParticipants: 8,
      matchingInterests: ["Board games", "Music", "Travel"],
      matchingWantToTry: ["Jazz Jam", "Board Game Strategy"],
    },
  },
  {
    id: "soon",
    name: "SOON",
    category: "Food & Drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "10% off specialty coffee, matcha, functional drinks, bagels & pastries",
    listSummary: "10% off your daily specialty matcha, bagels & pastries.",
    description:
      "SOON is a grab-and-go spot in Brussels for functional drinks & food. Think specialty coffee, creative drinks, functional shakes and freshly toasted fuelling bagels made with sourdough bagels from Brood Boulangerie — built for morning rituals and coworking lunch breaks.",
    offerTerms: [
      "Show your Cohabs profile at the till for 10% off the entire menu",
      "Valid all day on matcha, espresso, bagels, cookies & shakes",
    ],
    websiteUrl: "https://www.thesooner.be",
    logoMark: "SOON",
    logoBgHex: "#E34C26",
    logoTextHex: "#FFFFFF",
    heroTheme: "matcha",
    suggestedMeetup: {
      title: "Matcha & Sourdough Bagel Coworking Break at SOON",
      activityTag: "Coffee",
      cohabsCategory: "Connect",
      description:
        "Midday WFH break for iced matcha & sourdough bagels with 10% off at SOON.",
      timeSlot: "lunch_break",
      scheduledLabel: "Thu 12:30",
      location: "SOON Café, Ixelles",
      minParticipants: 2,
      maxParticipants: 4,
      matchingInterests: ["Coffee", "Tech", "Books"],
      matchingWantToTry: ["Founder Pitching"],
    },
  },
  {
    id: "swapfiets",
    name: "Swapfiets",
    category: "Mobility",
    filterGroup: "Mobility & Utility",
    city: "Brussels",
    offerHeadline: "Get €30 off your first Swapfiets subscription",
    listSummary: "€30 off your Swapfiets blue-tire bike membership (code COHAB30).",
    description:
      "Swapfiets is a bike subscription service that gives you access to a reliable city or e-bike for a fixed monthly fee, including full maintenance, theft protection, and rapid home swaps or repairs whenever you need them.",
    offerTerms: [
      "€30 off your first Swapfiets subscription",
      "Valid for new Swapfiets customers only",
      "Use the dedicated Cohabs discount code when signing up: COHAB30",
      "The discount applies to your first subscription month only",
    ],
    promoCode: "COHAB30",
    websiteUrl: "https://www.swapfiets.be",
    logoMark: "SF",
    logoBgHex: "#1E88E5",
    logoTextHex: "#FFFFFF",
    heroTheme: "bike",
    suggestedMeetup: {
      title: "Sunday Bike Ride to Bois de la Cambre & Tervuren",
      activityTag: "Travel",
      cohabsCategory: "Move",
      description:
        "Morning social cycle across Brussels parks! Need wheels? Grab €30 off Swapfiets with code COHAB30.",
      timeSlot: "sun_morn",
      scheduledLabel: "Sun 10:30",
      location: "Flagey Fountain Start",
      minParticipants: 3,
      maxParticipants: 8,
      matchingInterests: ["Travel", "Photography", "Running"],
      matchingWantToTry: ["Film Photography"],
    },
  },
  {
    id: "tanto",
    name: "Tanto",
    category: "Food & Drink",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline:
      "€15 off 1st order, €10 off 2nd order, and 10% off every order through 2026",
    listSummary: "Chef-prepared Brussels dinners straight to your house door.",
    description:
      "Tanto is a Brussels-based meal service delivering chef-prepared, ready-to-eat dinners straight to your door. Enjoy healthy and tasty balanced meals without industrial shortcuts — heat, plate, and share dinner around the kitchen table on busy weeknights.",
    offerTerms: [
      "Register via tantocuisine.com/c/cohabs to automatically benefit from the offer",
      "Alternatively, enter the discount code CORP-COHABS at checkout on your first order",
      "Includes €15 off order #1, €10 off order #2, and 10% off every order until 31 December 2026",
    ],
    promoCode: "CORP-COHABS",
    websiteUrl: "https://tantocuisine.com/c/cohabs",
    logoMark: "Tanto",
    logoBgHex: "#2E3A2F",
    logoTextHex: "#FAF8F5",
    heroTheme: "tanto",
    suggestedMeetup: {
      title: "Zero-Cook Weeknight House Dinner (Tanto Chef Feast)",
      activityTag: "Cooking",
      cohabsCategory: "Connect",
      description:
        "Long workday? Pool our Tanto €15-off welcome perk (CORP-COHABS) and eat chef-prepared pasta & grain bowls together.",
      timeSlot: "weekday_eve",
      scheduledLabel: "Tue 19:30",
      location: "House Dining Table",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Cooking", "Tech", "Cinema"],
      matchingWantToTry: ["Language Exchange"],
    },
  },
  {
    id: "tero-padel",
    name: "Tero Padel",
    category: "Sport",
    filterGroup: "Sport",
    city: "Brussels",
    offerHeadline: "Court for doubles costs 40€ instead of 48€ (10€ per person)",
    listSummary: "Mon–Fri 9am–5pm doubles court at €40 (€10 per resident).",
    description:
      "Tero Padel Louise is a padel sports venue where you can rent indoor glass courts and play padel right in Ixelles. Padel is an accessible social racket sport played in doubles (4 people in total) — ideal for fast 60-minute housemate matches.",
    offerTerms: [
      "From Monday to Friday between 9am and 5pm — court costs 40 euros instead of 48 (€10/person).",
      "Create your player account first via the Cohabs Tero Padel registration link.",
      "Show your Cohabs profile when arriving at reception.",
    ],
    websiteUrl: "https://www.teropadel.com",
    logoMark: "tero",
    logoBgHex: "#13294B",
    logoTextHex: "#FFFFFF",
    heroTheme: "padel",
    suggestedMeetup: {
      title: "€10/Person Doubles Padel Match at Tero Louise",
      activityTag: "Padel",
      cohabsCategory: "Move",
      description:
        "Need 4 players for an indoor off-peak padel court at Tero Padel Louise using the €40 Cohabs court deal (€10 each)!",
      timeSlot: "lunch_break",
      scheduledLabel: "Thu 12:30",
      location: "Tero Padel Louise, Brussels",
      minParticipants: 4,
      maxParticipants: 4,
      matchingInterests: ["Padel", "Running", "Climbing"],
      matchingWantToTry: ["Padel"],
    },
  },
  {
    id: "the-unusual",
    name: "The Unusual",
    category: "Food, Drink & Entertainment",
    filterGroup: "Culture & Bars",
    city: "Brussels",
    offerHeadline: "10% OFF workshops (cohaps/cohabs10) & €0.50 OFF the entire menu",
    listSummary: "10% off workshops & €0.50 off the menu by showing Cohabs app.",
    description:
      "The Unusual is a creative café-bar & cultural workshop hub near Grand-Place mixing specialty lattes, aperitivo events, ceramics/painting workshops, and lively evening mixers.",
    offerTerms: [
      "Get 10% off all workshops and experiences listed on their website using promo code cohabs10 at checkout",
      "Enjoy €0.50 off anything on the menu by showing your Cohabs app at the till",
    ],
    promoCode: "cohabs10",
    websiteUrl: "https://www.theunusual.be",
    logoMark: "TU",
    logoBgHex: "#1E1B22",
    logoTextHex: "#F4D19B",
    heroTheme: "unusual",
    suggestedMeetup: {
      title: "Creative Workshop & Aperitivo Night at The Unusual",
      activityTag: "Art",
      cohabsCategory: "Create",
      description:
        "Join a creative workshop (10% off via cohabs10) and grab €0.50-off drinks afterward.",
      timeSlot: "sat_aft",
      scheduledLabel: "Sat 15:30",
      location: "The Unusual, Warmoesberg 49",
      minParticipants: 2,
      maxParticipants: 6,
      matchingInterests: ["Art", "Coffee", "Photography", "Music"],
      matchingWantToTry: ["Pottery", "Film Photography"],
    },
  },
  {
    id: "woodpecker-family",
    name: "Woodpecker Family",
    category: "Coffee & drinks",
    filterGroup: "Food & Drinks",
    city: "Brussels",
    offerHeadline: "10% off all drinks at Woodpecker 20 & Sainte-Catherine",
    listSummary: "10% off specialty coffee, matcha & fresh juices across Brussels.",
    description:
      "Woodpecker is a beloved Brussels café concept combining specialty coffee, ceremonial matcha, fresh cold-pressed juices and legendary brunch plates across sunny terraces at Woodpecker 20 and Woodpecker Sainte-Catherine.",
    offerTerms: [
      "Enjoy 10% off all your drinks at Woodpecker 20 and Woodpecker Sainte-Catherine",
      "Just show your Cohabs profile to the barista before ordering",
    ],
    websiteUrl: "https://www.woodpecker.family",
    logoMark: "WP",
    logoBgHex: "#2D4A3E",
    logoTextHex: "#FAF8F5",
    heroTheme: "cafe",
    suggestedMeetup: {
      title: "Saturday Brunch & Matcha at Woodpecker Ste-Catherine",
      activityTag: "Coffee",
      cohabsCategory: "Connect",
      description:
        "Weekend brunch table on the terrace — 10% off all coffee & matcha drinks when showing your Cohabs profile.",
      timeSlot: "sat_morn",
      scheduledLabel: "Sat 10:30",
      location: "Woodpecker Sainte-Catherine",
      minParticipants: 3,
      maxParticipants: 6,
      matchingInterests: ["Coffee", "Travel", "Books"],
      matchingWantToTry: ["Language Exchange"],
    },
  },
];

const PERK_COST_EUR: Record<string, number> = {
  "animo-studios": 15,
  "bar-and-beurre": 6,
  buddy: 0,
  "chouette-canette": 6,
  "comic-sans": 8,
  "cups-and-rolls": 5,
  darts: 8,
  forcado: 5,
  gringo: 12,
  "happy-hours-market": 4,
  "la-source-beer-co": 9,
  "la-tricoterie": 7,
  "le-17-45": 16,
  "olive-oil-from-the-sea": 8,
  "paname-kebab": 10,
  "share-and-fun": 8,
  soon: 5,
  swapfiets: 0,
  tanto: 14,
  "tero-padel": 10,
  "the-unusual": 10,
  "woodpecker-family": 8,
};

export function getPerkEstimatedCostEur(perk: Pick<CohabsPerkRecord, "id">): number {
  return PERK_COST_EUR[perk.id] ?? 8;
}

export function getPerksForCity(city: string): CohabsPerkRecord[] {
  const normalizedCity = city.trim().toLowerCase();
  const matched = COHABS_PERKS_CATALOG.filter(
    (perk) =>
      perk.city.toLowerCase() === normalizedCity || perk.city === "All Cities",
  );
  return matched.length > 0
    ? matched
    : COHABS_PERKS_CATALOG.filter((p) => p.city === "All Cities");
}

export function getPerkById(id: string): CohabsPerkRecord | undefined {
  return COHABS_PERKS_CATALOG.find((p) => p.id === id);
}

export function recommendPerksForMember(
  member: CommunityMember,
  city: string,
  limit = 4,
): PerkRecommendation[] {
  const memberInterests = new Set(member.interests.map((i) => i.toLowerCase()));
  const memberWantToTry = new Set(member.wantToTry.map((i) => i.toLowerCase()));
  const memberSlots = new Set(member.availability);
  const normalizedCity = city.trim().toLowerCase();
  const budgetLimitEur =
    member.budgetPref === "free"
      ? 0
      : member.budgetPref === "up_to_15"
        ? 15
        : Number.POSITIVE_INFINITY;

  const cityCatalog = getPerksForCity(city);
  const affordable = cityCatalog.filter(
    (perk) => getPerkEstimatedCostEur(perk) <= budgetLimitEur,
  );
  const candidateCatalog = affordable.length > 0 ? affordable : cityCatalog;

  const scoredWithRaw = candidateCatalog.map((perk) => {
    let rawScore = 42;
    const reasons: string[] = [];

    const matchedInterest = perk.suggestedMeetup.matchingInterests.find((tag) =>
      memberInterests.has(tag.toLowerCase()),
    );
    if (matchedInterest) {
      rawScore += 28;
      reasons.push(`Matches ${matchedInterest}`);
    }

    const matchedWant = perk.suggestedMeetup.matchingWantToTry.find((tag) =>
      memberWantToTry.has(tag.toLowerCase()),
    );
    if (matchedWant) {
      rawScore += 22;
      reasons.push(`Want to try: ${matchedWant}`);
    }

    if (memberSlots.has(perk.suggestedMeetup.timeSlot)) {
      rawScore += 18;
      reasons.push(`Fits ${perk.suggestedMeetup.scheduledLabel}`);
    }

    if (
      perk.city.toLowerCase() === normalizedCity ||
      perk.city === "All Cities"
    ) {
      rawScore += 8;
    }

    const sizePrefs = member.groupSizePrefs?.length
      ? member.groupSizePrefs
      : [member.groupSizePref];
    if (
      (sizePrefs.includes("buddy") &&
        perk.suggestedMeetup.maxParticipants <= 4) ||
      (sizePrefs.includes("group") &&
        perk.suggestedMeetup.maxParticipants >= 6) ||
      (sizePrefs.includes("small") &&
        perk.suggestedMeetup.maxParticipants >= 4 &&
        perk.suggestedMeetup.maxParticipants <= 6)
    ) {
      rawScore += 6;
    }

    if (reasons.length === 0) {
      reasons.push(`Cohabs Perk: ${perk.name.split(" - ")[0]}`);
    }

    return {
      perk,
      rawScore,
      score: Math.min(95, rawScore),
      reasons,
    };
  });

  scoredWithRaw.sort(
    (a, b) =>
      b.rawScore - a.rawScore ||
      a.perk.name.localeCompare(b.perk.name),
  );

  return scoredWithRaw.slice(0, Math.max(1, limit)).map(({ perk, score, reasons }) => ({
    perk,
    score,
    reasons,
  }));
}
