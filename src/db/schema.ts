import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  AvailabilitySlot,
  CohabsCategory,
  CommitmentStatus,
  DinnerKitConfig,
  GroupSizePref,
  MeetupOrigin,
  MeetupStatus,
  NotificationDelivery,
  ParticipantStatus,
  SocialScope,
} from "@/lib/community-types";
import type {
  Category,
  DietaryTag,
  ProductSource,
  SplitMode,
  StockStatus,
} from "@/lib/pantry-types";

export const userRoleEnum = pgEnum("user_role", ["member", "admin"]);

export type UserRole = "member" | "admin";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
};

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const houses = pgTable("houses", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  neighborhood: text("neighborhood").notNull(),
  city: text("city").notNull().default("Brussels"),
  atmosphere: text("atmosphere").notNull().default("Lively"),
  energyClass: text("energy_class").notNull().default("B"),
  nextBatchCutoff: text("next_batch_cutoff").notNull().default("Sunday 18:00"),
  deliveryFeeEur: numeric("delivery_fee_eur", { precision: 10, scale: 2 })
    .notNull()
    .default("5.95"),
  inviteCode: text("invite_code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand").notNull(),
  store: text("store").notNull(),
  category: text("category").$type<Category>().notNull(),
  unit: text("unit").notNull(),
  priceEur: numeric("price_eur", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  dietaryTags: jsonb("dietary_tags")
    .$type<DietaryTag[]>()
    .notNull()
    .default([]),
  isStaple: boolean("is_staple").notNull().default(false),
  source: text("source").$type<ProductSource>().notNull().default("seed"),
  externalCode: text("external_code").unique(),
  lastScrapedAt: timestamp("last_scraped_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const scrapeRuns = pgTable("scrape_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  store: text("store").notNull(),
  source: text("source").notNull(),
  status: text("status").notNull(),
  itemsFetched: integer("items_fetched").notNull().default(0),
  itemsUpserted: integer("items_upserted").notNull().default(0),
  notes: text("notes"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const houseMembers = pgTable("house_members", {
  id: text("id").primaryKey(),
  houseId: text("house_id").notNull().default("flagey-10"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  room: text("room").notNull(),
  avatarInitials: text("avatar_initials").notNull(),
  dietary: text("dietary").$type<DietaryTag>().notNull().default("none"),
  isAwayThisWeek: boolean("is_away_this_week").notNull().default(false),
  interests: jsonb("interests").$type<string[]>().notNull().default([]),
  wantToTry: jsonb("want_to_try").$type<string[]>().notNull().default([]),
  availability: jsonb("availability")
    .$type<AvailabilitySlot[]>()
    .notNull()
    .default([]),
  groupSizePref: text("group_size_pref")
    .$type<GroupSizePref>()
    .notNull()
    .default("small"),
  job: text("job").notNull().default("Resident"),
  nationality: text("nationality").notNull().default("BE"),
  bio: text("bio").notNull().default(""),
  isHouseAmbassador: boolean("is_house_ambassador").notNull().default(false),
  openToCrossHouse: boolean("open_to_cross_house").notNull().default(true),
  optedInThisWeekend: boolean("opted_in_this_weekend").notNull().default(false),
  weekendNote: text("weekend_note").notNull().default(""),
  socialScope: text("social_scope").$type<SocialScope>().notNull().default("city"),
  socialScopes: jsonb("social_scopes")
    .$type<SocialScope[]>()
    .notNull()
    .default(["city"]),
  preferredTimeWindow: text("preferred_time_window")
    .notNull()
    .default("18:00-22:00"),
  clubNames: jsonb("club_names").$type<string[]>().notNull().default([]),
  moveInDate: text("move_in_date"),
  moveOutDate: text("move_out_date"),
  leaseEndDate: text("lease_end_date"),
  stayMonths: doublePrecision("stay_months").notNull().default(6),
  eventsAttendedCount: integer("events_attended_count").notNull().default(0),
  weeklySuggestionCap: integer("weekly_suggestion_cap").notNull().default(3),
  suggestionsPaused: boolean("suggestions_paused").notNull().default(false),
  weeklyNotificationCap: integer("weekly_notification_cap").notNull().default(3),
  notificationDelivery: text("notification_delivery")
    .$type<NotificationDelivery>()
    .notNull()
    .default("batched_digest"),
  quietHoursStart: text("quiet_hours_start").notNull().default("22:00"),
  quietHoursEnd: text("quiet_hours_end").notNull().default("09:00"),
  suggestionsSentThisWeek: integer("suggestions_sent_this_week")
    .notNull()
    .default(0),
  notificationsSentThisWeek: integer("notifications_sent_this_week")
    .notNull()
    .default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const meetups = pgTable("meetups", {
  id: text("id").primaryKey(),
  city: text("city").notNull().default("Brussels"),
  houseId: text("house_id").notNull().default("flagey-10"),
  title: text("title").notNull(),
  activityTag: text("activity_tag").notNull(),
  cohabsCategory: text("cohabs_category").$type<CohabsCategory>().notNull(),
  description: text("description").notNull(),
  timeSlot: text("time_slot").$type<AvailabilitySlot>().notNull(),
  scheduledLabel: text("scheduled_label").notNull(),
  location: text("location").notNull(),
  minParticipants: integer("min_participants").notNull().default(2),
  maxParticipants: integer("max_participants").notNull().default(5),
  status: text("status").$type<MeetupStatus>().notNull().default("suggested"),
  origin: text("origin").$type<MeetupOrigin>().notNull().default("auto_match"),
  createdByMemberId: text("created_by_member_id").notNull(),
  finalizedPlan: text("finalized_plan").notNull().default(""),
  dinnerKit: jsonb("dinner_kit").$type<DinnerKitConfig | null>().default(null),
  scope: text("scope").$type<SocialScope>().notNull().default("city"),
  videoLink: text("video_link"),
  partnerPerkId: text("partner_perk_id"),
  aiWhyMatched: text("ai_why_matched").notNull().default(""),
  estimatedCost: text("estimated_cost").notNull().default("Free"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const meetupParticipants = pgTable(
  "meetup_participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetupId: text("meetup_id")
      .notNull()
      .references(() => meetups.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => houseMembers.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<ParticipantStatus>()
      .notNull()
      .default("invited"),
    commitmentStatus: text("commitment_status")
      .$type<CommitmentStatus>()
      .notNull()
      .default("tentative"),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("meetup_participants_meetup_member_idx").on(
      table.meetupId,
      table.memberId,
    ),
  ],
);

export const meetupMessages = pgTable("meetup_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  meetupId: text("meetup_id")
    .notNull()
    .references(() => meetups.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull(),
  memberName: text("member_name").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const batchItems = pgTable("batch_items", {
  id: text("id").primaryKey(),
  houseId: text("house_id").notNull().default("maison-louise"),
  productId: text("product_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").$type<StockStatus>().notNull().default("running_low"),
  splitMode: text("split_mode").$type<SplitMode>().notNull().default("all_home"),
  optedInMemberIds: jsonb("opted_in_member_ids")
    .$type<string[]>()
    .notNull()
    .default([]),
  addedByMemberId: text("added_by_member_id").notNull(),
  isRecurring: boolean("is_recurring").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const batchOrders = pgTable("batch_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  houseId: text("house_id").notNull().default("maison-louise"),
  referenceCode: text("reference_code").notNull(),
  totalEur: numeric("total_eur", { precision: 10, scale: 2 }).notNull(),
  activeMemberCount: integer("active_member_count").notNull(),
  summaryText: text("summary_text").notNull(),
  confirmedByMemberId: text("confirmed_by_member_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const partners = pgTable("partners", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  city: text("city").notNull().default("Brussels"),
  offerHeadline: text("offer_headline").notNull(),
  description: text("description").notNull(),
  offerTerms: jsonb("offer_terms").$type<string[]>().notNull().default([]),
  promoCode: text("promo_code"),
  websiteUrl: text("website_url").notNull().default(""),
  isFeaturedSponsor: boolean("is_featured_sponsor").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
