import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const MOCK_CSV_DIR =
  process.env.MOCK_DATA_CSV_DIR || "/home/or/Downloads/cohabs-mock-data/csv";
const OUT_PATH = path.resolve("data/SEED_COMMUNITY.json");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const headers = rows[0] ?? [];
  return rows.slice(1).map((vals) => {
    const obj = {};
    for (let idx = 0; idx < headers.length; idx++) {
      obj[headers[idx]] = vals[idx] ?? "";
    }
    return obj;
  });
}

function loadCsv(name) {
  return parseCsv(readFileSync(path.join(MOCK_CSV_DIR, `${name}.csv`), "utf8"));
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const SLOTS = [
  "weekday_morn",
  "lunch_break",
  "weekday_eve",
  "fri_eve",
  "sat_morn",
  "sat_aft",
  "sat_eve",
  "sun_morn",
  "sun_aft",
  "sun_eve",
];

const WANT_TO_TRY_POOL = [
  "Padel",
  "Pottery",
  "Sourdough Baking",
  "Bouldering",
  "Language Exchange",
  "Film Photography",
  "Run Club 5K",
  "Board Game Strategy",
  "Jazz Jam",
  "Founder Pitching",
];

const GROUP_PREFS = ["buddy", "small", "small", "group"];

function deriveInitials(name) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function slotFromIsoDatetime(dt) {
  // dt like "2026-12-30 07:00:00"
  const parsed = new Date(dt.replace(" ", "T") + "Z");
  if (Number.isNaN(parsed.getTime())) {
    return { timeSlot: "sat_aft", scheduledLabel: "Sat 15:00" };
  }
  const day = parsed.getUTCDay(); // 0=Sun..6=Sat
  const hour = parsed.getUTCHours();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthNames = [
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
  const label = `${dayNames[day]} ${parsed.getUTCDate()} ${monthNames[parsed.getUTCMonth()]} · ${String(
    hour + 11 > 21 ? 19 : Math.max(8, hour + 11),
  ).padStart(2, "0")}:00`;

  let timeSlot = "weekday_eve";
  if (day === 5) timeSlot = "fri_eve";
  else if (day === 6) timeSlot = hour < 12 ? "sat_morn" : hour < 17 ? "sat_aft" : "sat_eve";
  else if (day === 0) timeSlot = hour < 12 ? "sun_morn" : hour < 17 ? "sun_aft" : "sun_eve";
  else if (hour < 9) timeSlot = "weekday_morn";
  else if (hour <= 13) timeSlot = "lunch_break";
  return { timeSlot, scheduledLabel: label };
}

function inferActivityTag(title, category) {
  const t = title.toLowerCase();
  if (t.includes("run")) return "Running";
  if (t.includes("boulder") || t.includes("climb")) return "Bouldering";
  if (t.includes("padel")) return "Padel";
  if (t.includes("yoga")) return "Yoga";
  if (t.includes("bike")) return "Running";
  if (t.includes("cook") || t.includes("pasta") || t.includes("dinner")) return "Cooking";
  if (t.includes("photo")) return "Photography";
  if (t.includes("board game") || t.includes("quiz")) return "Board games";
  if (t.includes("book")) return "Books";
  if (t.includes("founder") || t.includes("cowork")) return "Tech";
  if (t.includes("language")) return "Language Exchange";
  if (t.includes("rooftop") || t.includes("party") || t.includes("drink")) return "Coffee";
  if (category === "Move") return "Running";
  if (category === "Create") return "Cooking";
  return "Coffee";
}

function main() {
  const cities = Object.fromEntries(loadCsv("cities").map((c) => [c.id, c]));
  const rawHouses = loadCsv("houses");
  const allRooms = loadCsv("rooms");
  const rawRooms = Object.fromEntries(allRooms.map((r) => [r.id, r]));
  const rawMembers = Object.fromEntries(loadCsv("members").map((m) => [m.id, m]));
  const activeLeases = loadCsv("leases").filter((l) => l.status === "active");
  const rawTickets = loadCsv("tickets");
  const rawClubs = loadCsv("clubs");
  const clubs = Object.fromEntries(rawClubs.map((c) => [c.id, c]));
  const rawClubMembers = loadCsv("club_members");
  const clubsByMember = new Map();
  const memberCountByClub = new Map();
  for (const cm of rawClubMembers) {
    memberCountByClub.set(cm.clubId, (memberCountByClub.get(cm.clubId) ?? 0) + 1);
    const cName = clubs[cm.clubId]?.name;
    if (!cName) continue;
    const arr = clubsByMember.get(cm.memberId) ?? [];
    if (!arr.includes(cName)) arr.push(cName);
    clubsByMember.set(cm.memberId, arr);
  }
  const rawEvents = loadCsv("events");
  const rawAttendees = loadCsv("event_attendees");

  // 1. Houses (24) enriched with rooms.csv & tickets.csv metrics
  const houseIdMap = new Map();
  const housesByCity = new Map();
  const usedCodes = new Set();

  const roomsByHouseRawId = new Map();
  for (const r of allRooms) {
    if (r.isOffMarket === "true") continue;
    const arr = roomsByHouseRawId.get(r.houseId) ?? [];
    arr.push(r);
    roomsByHouseRawId.set(r.houseId, arr);
  }

  const activeLeasesByHouseRawId = new Map();
  for (const l of activeLeases) {
    activeLeasesByHouseRawId.set(
      l.houseId,
      (activeLeasesByHouseRawId.get(l.houseId) ?? 0) + 1,
    );
  }

  const ticketsByHouseRawId = new Map();
  for (const t of rawTickets) {
    const arr = ticketsByHouseRawId.get(t.houseId) ?? [];
    arr.push(t);
    ticketsByHouseRawId.set(t.houseId, arr);
  }

  const houseTickets = [];

  const houses = rawHouses.map((h) => {
    const cityName = cities[h.cityId]?.name ?? "Brussels";
    const id = slugify(h.name);
    houseIdMap.set(h.id, id);

    let codePrefix = slugify(h.name.split(" ")[0] || h.name).toUpperCase().slice(0, 9);
    if (usedCodes.has(codePrefix)) {
      codePrefix = slugify(h.name).toUpperCase().replace(/-/g, "").slice(0, 9);
    }
    usedCodes.add(codePrefix);

    const hRooms = roomsByHouseRawId.get(h.id) ?? [];
    const totalRooms = hRooms.length || Number.parseInt(h.bedrooms, 10) || 20;
    const occupiedRooms = Math.min(totalRooms, activeLeasesByHouseRawId.get(h.id) ?? 0);
    const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 95;
    const avgRentEur =
      hRooms.length > 0
        ? Math.round(
            hRooms.reduce((acc, r) => acc + (Number.parseFloat(r.rent) || 0), 0) /
              hRooms.length,
          )
        : 920;

    const hTickets = (ticketsByHouseRawId.get(h.id) ?? []).sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
    const openTicketCount = hTickets.filter((t) => t.status !== "closed").length;
    const solvedDurations = hTickets
      .filter((t) => t.solvedAt && t.createdAt)
      .map((t) => {
        const ms =
          new Date(t.solvedAt.replace(" ", "T") + "Z").getTime() -
          new Date(t.createdAt.replace(" ", "T") + "Z").getTime();
        return Number.isFinite(ms) && ms >= 0 ? ms / 3600000 : null;
      })
      .filter((v) => v !== null);
    const avgSolveHours =
      solvedDurations.length > 0
        ? Math.round(
            solvedDurations.reduce((a, b) => a + b, 0) / solvedDurations.length,
          )
        : 48;

    const recentOpen = hTickets.filter((t) => t.status !== "closed").slice(0, 4);
    const recentClosed = hTickets.filter((t) => t.status === "closed").slice(0, 4);
    for (const t of [...recentOpen, ...recentClosed].slice(0, 6)) {
      houseTickets.push({
        id: t.id,
        houseId: id,
        category: t.category || "Maintenance",
        title: t.title || `${t.category} request`,
        description: t.description || "",
        status: t.status || "closed",
        priority: t.priority || "medium",
        scope: t.scope || "common-area",
        createdAt: t.createdAt ? t.createdAt.slice(0, 10) : "2026-12-01",
      });
    }

    const mapped = {
      id,
      name: `Cohabs ${h.name}`,
      neighborhood: `${h.district}, ${cityName}`,
      city: cityName,
      atmosphere: h.atmosphere || "Lively",
      energyClass: h.energyClass || "B",
      inviteCode: `${codePrefix}-2026`,
      totalRooms,
      occupiedRooms,
      occupancyPct,
      avgRentEur,
      openTicketCount,
      avgSolveHours,
    };
    const list = housesByCity.get(cityName) ?? [];
    list.push(mapped);
    housesByCity.set(cityName, list);
    return mapped;
  });

  const mappedClubs = rawClubs.map((c) => ({
    id: c.id,
    city: cities[c.cityId]?.name ?? "Brussels",
    name: c.name,
    category: c.cohabsCategory || "Connect",
    description: c.description || "",
    capacity: Number.parseInt(c.capacity, 10) || 40,
    memberCount: memberCountByClub.get(c.id) ?? 0,
  }));

  // 2. Active Residents (532)
  const confirmedAttCountByMember = new Map();
  for (const att of rawAttendees) {
    if (att.status === "confirmed") {
      confirmedAttCountByMember.set(
        att.memberId,
        (confirmedAttCountByMember.get(att.memberId) ?? 0) + 1,
      );
    }
  }

  const seenMemberIds = new Set();
  const members = [];
  const membersByCity = new Map();

  for (const lease of activeLeases) {
    const m = rawMembers[lease.memberId];
    const hSlug = houseIdMap.get(lease.houseId);
    if (!m || !hSlug || seenMemberIds.has(m.id)) {
      continue;
    }
    seenMemberIds.add(m.id);

    const room = rawRooms[lease.roomId];
    const fullName = `${m.firstName} ${m.lastName}`.trim();
    const interests = m.interests
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const seed = hashString(m.id);

    const tryCandidates = WANT_TO_TRY_POOL.filter(
      (tag) => !interests.some((i) => i.toLowerCase() === tag.toLowerCase()),
    );
    const wantToTry = [
      tryCandidates[seed % tryCandidates.length],
      tryCandidates[(seed + 3) % tryCandidates.length],
    ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

    const slotCount = 2 + (seed % 3); // 2-4 slots
    const availability = [];
    for (let i = 0; i < slotCount; i++) {
      const slot = SLOTS[(seed + i * 3) % SLOTS.length];
      if (!availability.includes(slot)) {
        availability.push(slot);
      }
    }

    const dietaryOptions = ["none", "none", "none", "vegetarian", "vegan", "pescetarian"];
    const dietary = dietaryOptions[seed % dietaryOptions.length];
    const isAmbassador = m.isHouseAmbassador === "true";
    const isAwayThisWeek = !isAmbassador && seed % 25 === 0; // ~4% away
    const openToCrossHouse = seed % 5 !== 0; // 80% open to cross-house, 20% house-only (Artur's insight)
    const socialScope = openToCrossHouse ? "city" : "house_only";
    const optedInThisWeekend = !isAwayThisWeek && seed % 5 < 2; // ~38% opted in for this weekend
    const weekendNotes = [
      "Up for casual dinner or 5K run!",
      "Looking to try something new this Saturday",
      "Free Friday night — let's cook!",
      "Down for coffee or board games in the house",
    ];
    const weekendNote = optedInThisWeekend
      ? weekendNotes[seed % weekendNotes.length]
      : "";
    const priorAtt = confirmedAttCountByMember.get(m.id) ?? 0;
    const moveInDate = lease.moveInDate || lease.startDate || "2026-06-12";
    const moveOutDate = lease.moveoutDate || null;
    const leaseEndDate = lease.endDate || null;
    const endRefMs = new Date(moveOutDate || "2026-12-12").getTime();
    const startRefMs = new Date(moveInDate).getTime();
    const rawStay = (endRefMs - startRefMs) / (1000 * 60 * 60 * 24 * 30.4375);
    const stayMonths = Math.max(
      1,
      Math.round((Number.isFinite(rawStay) ? rawStay : 6) * 10) / 10,
    );

    const cityName = houses.find((h) => h.id === hSlug)?.city ?? "Brussels";
    const resident = {
      id: m.id,
      houseId: hSlug,
      userId: null,
      name: fullName,
      room: room ? `Room ${room.number}` : "Room 1",
      avatarInitials: deriveInitials(fullName),
      birthDate: m.birthdate || null,
      dietary,
      isAwayThisWeek,
      interests: interests.length > 0 ? interests : ["Cooking", "Coffee"],
      wantToTry,
      availability,
      groupSizePref: GROUP_PREFS[seed % GROUP_PREFS.length],
      job: m.job || "Resident",
      nationality: m.nationality || "BE",
      bio: isAmbassador
        ? `${cityName} House Ambassador · ${m.job || "Community host"}.`
        : `${m.job || "Resident"} from ${m.nationality || "EU"} · ${interests.slice(0, 2).join(" & ") || "Coliving"}.`,
      isHouseAmbassador: isAmbassador,
      openToCrossHouse,
      optedInThisWeekend,
      weekendNote,
      socialScope,
      clubNames: clubsByMember.get(m.id) ?? [],
      moveInDate,
      moveOutDate,
      leaseEndDate,
      stayMonths,
      eventsAttendedCount: priorAtt,
      weeklySuggestionCap: 3,
      suggestionsPaused: false,
      weeklyNotificationCap: 3,
      notificationDelivery: "batched_digest",
      quietHoursStart: "22:00",
      quietHoursEnd: "09:00",
      suggestionsSentThisWeek: 0,
      notificationsSentThisWeek: 0,
    };

    members.push(resident);
    const cList = membersByCity.get(cityName) ?? [];
    cList.push(resident);
    membersByCity.set(cityName, cList);
  }

  // 3. Upcoming Real Events from events.csv (29 events >= 2026-12-11)
  const upcomingEvents = rawEvents.filter(
    (e) => !e.cancelledAt && e.startsAt >= "2026-12-11",
  );

  const meetups = [];
  const participants = [];
  const messages = [];
  const participantPairSeen = new Set();

  function buildDinnerKitForMeetup(title, activityTag, ownerMember) {
    const lower = `${title} ${activityTag}`.toLowerCase();
    if (
      !lower.includes("cook") &&
      !lower.includes("pasta") &&
      !lower.includes("dinner") &&
      !lower.includes("sourdough") &&
      !lower.includes("ramen") &&
      !lower.includes("tapas")
    ) {
      return null;
    }
    const ownerFirst = ownerMember ? ownerMember.name.split(" ")[0] : "Host";
    const ownerId = ownerMember ? ownerMember.id : null;
    if (lower.includes("pasta")) {
      return {
        enabled: true,
        mode: "bring_items",
        recipeName: "Fresh Cacio e Pepe & Burrata Night",
        totalBoxEur: 28.5,
        items: [
          { id: "dk_1", name: "Artisan Tonnarelli Pasta", qty: "800g", claimedByMemberId: ownerId, claimedByName: ownerFirst },
          { id: "dk_2", name: "Pecorino Romano & Black Pepper", qty: "250g", claimedByMemberId: null, claimedByName: null },
          { id: "dk_3", name: "Burrata & Cherry Tomatoes", qty: "2 packs", claimedByMemberId: null, claimedByName: null },
          { id: "dk_4", name: "Sourdough Baguette & Olive Oil", qty: "2 loaves", claimedByMemberId: null, claimedByName: null },
        ],
      };
    }
    if (lower.includes("sourdough")) {
      return {
        enabled: true,
        mode: "cohabs_box",
        recipeName: "Sourdough & Roasted Tomato Soup Kit",
        totalBoxEur: 24.0,
        items: [
          { id: "dk_1", name: "Organic Bread Flour & Starter", qty: "1.5kg", claimedByMemberId: ownerId, claimedByName: ownerFirst },
          { id: "dk_2", name: "San Marzano Tomatoes & Garlic", qty: "3 tins", claimedByMemberId: null, claimedByName: null },
          { id: "dk_3", name: "Fresh Basil & Plant Cream", qty: "1 bunch", claimedByMemberId: null, claimedByName: null },
        ],
      };
    }
    return {
      enabled: true,
      mode: "bring_items",
      recipeName: "Homemade Miso Ramen & Crispy Tofu Kit",
      totalBoxEur: 32.0,
      items: [
        { id: "dk_1", name: "Fresh Ramen Noodles & Miso Paste", qty: "1 pack", claimedByMemberId: ownerId, claimedByName: ownerFirst },
        { id: "dk_2", name: "Shiitake Mushrooms & Bok Choy", qty: "500g", claimedByMemberId: null, claimedByName: null },
        { id: "dk_3", name: "Smoked Tofu & Free-Range Eggs", qty: "6 pcs", claimedByMemberId: null, claimedByName: null },
        { id: "dk_4", name: "Scallions, Sesame & Chili Crisp", qty: "1 jar", claimedByMemberId: null, claimedByName: null },
      ],
    };
  }

  function addParticipant(meetupId, memberId, status, joinedAt, commitmentStatus) {
    if (!seenMemberIds.has(memberId)) return false;
    const pairKey = `${meetupId}::${memberId}`;
    if (participantPairSeen.has(pairKey)) return false;
    participantPairSeen.add(pairKey);
    const seed = hashString(pairKey);
    participants.push({
      id: `mp_${participants.length + 1}`,
      meetupId,
      memberId,
      status,
      commitmentStatus:
        commitmentStatus ??
        (status === "joined" && seed % 3 !== 0 ? "locked_in" : "tentative"),
      joinedAt,
    });
    return true;
  }

  for (const evt of upcomingEvents) {
    const cityName = cities[evt.cityId]?.name ?? "Brussels";
    const cityHouses = housesByCity.get(cityName) ?? houses;
    const hostHouseSlug =
      (evt.houseId && houseIdMap.get(evt.houseId)) || cityHouses[0].id;
    const hostHouse = houses.find((h) => h.id === hostHouseSlug) ?? cityHouses[0];
    const club = evt.clubId ? clubs[evt.clubId] : null;
    const { timeSlot, scheduledLabel } = slotFromIsoDatetime(evt.startsAt);
    const activityTag = inferActivityTag(evt.title, evt.cohabsCategory);

    // Filter attendees to active residents only
    const evtAttendees = rawAttendees.filter(
      (a) =>
        a.eventId === evt.id &&
        a.status === "confirmed" &&
        seenMemberIds.has(a.memberId),
    );
    const cap = Math.max(
      evtAttendees.length,
      Number.parseInt(evt.capacity, 10) || 16,
    );
    const minParticipants = Math.min(4, Math.max(2, Math.floor(cap * 0.25)));
    const creatorId =
      (seenMemberIds.has(evt.ownerId) ? evt.ownerId : null) ??
      evtAttendees[0]?.memberId ??
      (membersByCity.get(cityName)?.[0]?.id || members[0].id);

    const status =
      evtAttendees.length >= minParticipants ? "confirmed" : "suggested";

    const creatorMember = members.find((m) => m.id === creatorId) ?? members[0];
    meetups.push({
      id: evt.id,
      city: cityName,
      houseId: hostHouseSlug,
      title: club ? `${evt.title} (${club.name})` : evt.title,
      activityTag,
      cohabsCategory: evt.cohabsCategory || "Connect",
      description: club
        ? `${club.description} Open to ${cityName} members across houses.`
        : `Hosted at ${hostHouse.name} (${hostHouse.neighborhood}). Join housemates & neighbors in ${cityName}.`,
      timeSlot,
      scheduledLabel,
      location: `${hostHouse.name} Common Area`,
      minParticipants,
      maxParticipants: cap,
      status,
      origin: evt.ownerType === "cohabs" ? "ambassador" : "member_meetup",
      createdByMemberId: creatorId,
      finalizedPlan:
        status === "confirmed"
          ? `Meet at ${hostHouse.name} Common Area (${scheduledLabel}) — confirm attendance in chat!`
          : "",
      dinnerKit: buildDinnerKitForMeetup(evt.title, activityTag, creatorMember),
      scope: "city",
      videoLink: null,
      partnerPerkId: null,
      aiWhyMatched: "",
      estimatedCost: "Free",
      createdAt: "2026-12-11T10:00:00.000Z",
    });

    for (const att of evtAttendees) {
      addParticipant(
        evt.id,
        att.memberId,
        "joined",
        att.createdAt
          ? `${att.createdAt.replace(" ", "T")}Z`
          : "2026-12-11T10:05:00.000Z",
      );
    }
  }

  // 4. Add 12 Proactive AI Micro-Group Sparks (2 per city across all 6 cities)
  const PROACTIVE_TEMPLATES = [
    {
      city: "Brussels",
      houseId: "flagey-10",
      title: "Flagey 10 Friday Ramen & Dinner Kit",
      activityTag: "Cooking",
      cohabsCategory: "Create",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 19:30 · 2h",
      location: "Cohabs Flagey 10 Kitchen",
      description:
        "In-house cozy dinner for opted-in Flagey 10 housemates — claim 1 ingredient or split a €8/person Cohabs Dinner Box.",
      minParticipants: 3,
      maxParticipants: 6,
      origin: "auto_match",
      msg: "Grabbed noodles & miso! Claim scallions or tofu in the Dinner Kit panel below.",
    },
    {
      city: "Brussels",
      houseId: "flagey-10",
      title: "Flagey Ponds 5K Accountability Run",
      activityTag: "Running",
      cohabsCategory: "Move",
      timeSlot: "sat_morn",
      scheduledLabel: "Sat 10:00 · 45 min",
      location: "Cohabs Flagey 10 Front Door",
      description:
        "AI matched 4 Brussels residents free Saturday morning for a low-pressure 5K loop + flat white.",
      minParticipants: 3,
      maxParticipants: 5,
      origin: "auto_match",
      msg: "Meet by the Flagey 10 front steps at 09:55 — easy 6:00/km pace!",
    },
    {
      city: "Brussels",
      houseId: "flagey-10",
      title: "Brussels × NYC Lunch Coffee Roulette",
      activityTag: "Coffee",
      cohabsCategory: "Connect",
      timeSlot: "lunch_break",
      scheduledLabel: "Thu 12:30 · 20 min",
      location: "Flagey 10 Lounge / Video Corner",
      description:
        "15-minute spontaneous espresso pairing connecting Brussels & New York Cohabs residents.",
      minParticipants: 2,
      maxParticipants: 4,
      origin: "coffee_roulette",
      msg: "Grab an espresso and say hi to our Lenox 122 crew in NYC!",
    },
    {
      city: "Paris",
      houseId: "gambetta-11",
      title: "Gambetta Homemade Pasta & Wine Crew",
      activityTag: "Cooking",
      cohabsCategory: "Create",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 19:30 · 2h",
      location: "Cohabs Gambetta 11 Kitchen",
      description:
        "AI matched 4 Paris residents free Friday evening who love cooking.",
      minParticipants: 3,
      maxParticipants: 5,
      origin: "auto_match",
      msg: "Bringing fresh semolina flour — who is up for pesto or cacio e pepe?",
    },
    {
      city: "Paris",
      houseId: "belleville-56",
      title: "Buttes-Chaumont Morning Coffee & Run",
      activityTag: "Running",
      cohabsCategory: "Move",
      timeSlot: "sun_morn",
      scheduledLabel: "Sun 10:30 · 50 min",
      location: "Cohabs Belleville 56 Gate",
      description:
        "Small-group 4K hill loop in Parc des Buttes-Chaumont followed by croissants.",
      minParticipants: 2,
      maxParticipants: 5,
      origin: "auto_match",
      msg: null,
    },
    {
      city: "London",
      houseId: "west-hampstead-75",
      title: "Hampstead Heath Golden Hour Photo Walk",
      activityTag: "Photography",
      cohabsCategory: "Create",
      timeSlot: "sat_aft",
      scheduledLabel: "Sat 15:00 · 90 min",
      location: "Cohabs West Hampstead 75",
      description:
        "Matched London residents interested in Photography & Film Photography.",
      minParticipants: 2,
      maxParticipants: 4,
      origin: "auto_match",
      msg: "Phones or 35mm cameras both welcome!",
    },
    {
      city: "London",
      houseId: "tooting-100",
      title: "Sunday Strategy Board Games & Chai",
      activityTag: "Board games",
      cohabsCategory: "Connect",
      timeSlot: "sun_eve",
      scheduledLabel: "Sun 18:30 · 2h",
      location: "Cohabs Tooting 100 Living Room",
      description:
        "Cozy 4-player Catan & Wingspan table matched across London houses.",
      minParticipants: 3,
      maxParticipants: 5,
      origin: "auto_match",
      msg: null,
    },
    {
      city: "New York",
      houseId: "lenox-122",
      title: "Central Park North 5K & Bagel Club",
      activityTag: "Running",
      cohabsCategory: "Move",
      timeSlot: "sat_morn",
      scheduledLabel: "Sat 09:30 · 1h",
      location: "Cohabs Lenox 122 Steps",
      description:
        "Small accountability running group across Harlem & Brooklyn houses.",
      minParticipants: 3,
      maxParticipants: 5,
      origin: "auto_match",
      msg: "Bagels at Harlem Meer right after!",
    },
    {
      city: "New York",
      houseId: "crown-heights-907",
      title: "Brooklyn Builders & Designers Espresso",
      activityTag: "Tech",
      cohabsCategory: "Connect",
      timeSlot: "weekday_morn",
      scheduledLabel: "Wed 08:00 · 35 min",
      location: "Cohabs Crown Heights 907 Cowork",
      description:
        "Quick morning accountability check-in for remote workers and founders.",
      minParticipants: 2,
      maxParticipants: 5,
      origin: "auto_match",
      msg: null,
    },
    {
      city: "Madrid",
      houseId: "olavide-12",
      title: "Chamberí Tapas & Language Exchange",
      activityTag: "Language Exchange",
      cohabsCategory: "Connect",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 20:00 · 2h",
      location: "Cohabs Olavide 12 Patio",
      description:
        "Matched Spanish/English/French learners free Friday evening in Madrid.",
      minParticipants: 3,
      maxParticipants: 6,
      origin: "auto_match",
      msg: "¡Bienvenidos! 30 min EN, 30 min ES.",
    },
    {
      city: "Madrid",
      houseId: "azca-8",
      title: "Beginner Padel Doubles @ Azca",
      activityTag: "Padel",
      cohabsCategory: "Move",
      timeSlot: "sat_aft",
      scheduledLabel: "Sat 16:00 · 1h",
      location: "Cohabs Azca 8 → Padel Club",
      description:
        "1 more player confirms our 4-person Madrid Padel doubles match!",
      minParticipants: 4,
      maxParticipants: 4,
      origin: "auto_match",
      msg: null,
    },
    {
      city: "Milan",
      houseId: "dateo-5",
      title: "Porta Venezia Aperitivo & Sketchbook",
      activityTag: "Art",
      cohabsCategory: "Create",
      timeSlot: "fri_eve",
      scheduledLabel: "Fri 19:00 · 90 min",
      location: "Cohabs Dateo 5 Lounge",
      description:
        "Relaxed Friday evening aperitivo for Art & Photography enthusiasts in Milan.",
      minParticipants: 2,
      maxParticipants: 5,
      origin: "auto_match",
      msg: "Bring any sketchbook or camera!",
    },
    {
      city: "Milan",
      houseId: "bolivar-6",
      title: "Sunday Sourdough & Espresso Morning",
      activityTag: "Sourdough Baking",
      cohabsCategory: "Create",
      timeSlot: "sun_morn",
      scheduledLabel: "Sun 10:30 · 2h",
      location: "Cohabs Bolivar 6 Kitchen",
      description:
        "Weekend baking experiment for everyone wanting to try Sourdough Baking.",
      minParticipants: 2,
      maxParticipants: 4,
      origin: "auto_match",
      msg: null,
    },
    {
      city: "Brussels",
      houseId: "flagey-10",
      title: "Global Virtual Coworking & Founders Coffee",
      activityTag: "Tech",
      cohabsCategory: "Connect",
      timeSlot: "lunch_break",
      scheduledLabel: "Thu 12:30 · 45 min",
      location: "Global Video Room (All 6 Countries)",
      description:
        "Cross-city virtual coworking & coffee check-in linking Brussels, Paris, London, NY, Madrid & Milan.",
      minParticipants: 3,
      maxParticipants: 8,
      origin: "coffee_roulette",
      scope: "global_virtual",
      videoLink: "https://meet.jit.si/cohabs-meetup-global-cowork",
      aiWhyMatched: "Matched across 6 countries on midday Tech & Coffee overlap.",
      estimatedCost: "Free",
      msg: "Drop in from any kitchen or desk across our 6 countries!",
    },
    {
      city: "Brussels",
      houseId: "chatelain-50",
      title: "Worldwide Virtual Language Swap (EN / FR / ES)",
      activityTag: "Language Exchange",
      cohabsCategory: "Connect",
      timeSlot: "sat_aft",
      scheduledLabel: "Sat 16:00 · 50 min",
      location: "Global Video Room (Live Link)",
      description:
        "Friendly 25-min breakout language practice across Cohabs houses worldwide.",
      minParticipants: 4,
      maxParticipants: 8,
      origin: "coffee_roulette",
      scope: "global_virtual",
      videoLink: "https://meet.jit.si/cohabs-meetup-global-languages",
      aiWhyMatched: "Optimal 6–8 group size with Language Exchange & Travel fans worldwide.",
      estimatedCost: "Free",
      msg: "¡Hola! Salut! Ready for 25 min FR / ES / EN?",
    },
  ];

  for (let idx = 0; idx < PROACTIVE_TEMPLATES.length; idx++) {
    const tpl = PROACTIVE_TEMPLATES[idx];
    const cityRes = (membersByCity.get(tpl.city) ?? members).filter(
      (m) => !m.isAwayThisWeek,
    );
    const sameHouseFirst = [
      ...cityRes.filter((m) => m.houseId === tpl.houseId),
      ...cityRes.filter((m) => m.houseId !== tpl.houseId),
    ];

    const matchingCrew = sameHouseFirst.filter(
      (m) =>
        m.interests.includes(tpl.activityTag) ||
        m.wantToTry.includes(tpl.activityTag) ||
        m.availability.includes(tpl.timeSlot),
    );
    const chosen = (matchingCrew.length >= 2 ? matchingCrew : sameHouseFirst).slice(
      0,
      Math.max(2, tpl.minParticipants - 1),
    );

    const meetupId = `mtp_ai_${slugify(tpl.city)}_${idx + 1}`;
    const creator = chosen[0] ?? cityRes[0];

    meetups.push({
      id: meetupId,
      city: tpl.city,
      houseId: tpl.houseId,
      title: tpl.title,
      activityTag: tpl.activityTag,
      cohabsCategory: tpl.cohabsCategory,
      description: tpl.description,
      timeSlot: tpl.timeSlot,
      scheduledLabel: tpl.scheduledLabel,
      location: tpl.location,
      minParticipants: tpl.minParticipants,
      maxParticipants: tpl.maxParticipants,
      status: chosen.length >= tpl.minParticipants ? "confirmed" : "suggested",
      origin: tpl.origin,
      createdByMemberId: creator.id,
      finalizedPlan: "",
      dinnerKit: buildDinnerKitForMeetup(tpl.title, tpl.activityTag, creator),
      scope: tpl.scope ?? "city",
      videoLink: tpl.videoLink ?? null,
      partnerPerkId: tpl.partnerPerkId ?? null,
      aiWhyMatched: tpl.aiWhyMatched ?? "",
      estimatedCost: tpl.estimatedCost ?? "Free",
      createdAt: "2026-12-11T18:00:00.000Z",
    });

    chosen.forEach((m, mIdx) => {
      addParticipant(
        meetupId,
        m.id,
        mIdx < tpl.minParticipants - 1 ? "joined" : "invited",
        "2026-12-11T18:05:00.000Z",
      );
    });

    if (tpl.msg && creator) {
      messages.push({
        id: `msg_ai_${idx + 1}`,
        meetupId,
        memberId: creator.id,
        memberName: creator.name,
        body: tpl.msg,
        createdAt: "2026-12-11T18:10:00.000Z",
      });
    }
  }

  const out = {
    defaultHouseId: "flagey-10",
    houses,
    members,
    meetups,
    participants,
    messages,
    clubs: mappedClubs,
    houseTickets,
  };

  writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(
    `Generated ${OUT_PATH}: ${houses.length} houses (${housesByCity.size} cities), ${members.length} active residents, ${meetups.length} meetups, ${participants.length} participants, ${messages.length} messages, ${mappedClubs.length} clubs, ${houseTickets.length} tickets.`,
  );
}

main();
