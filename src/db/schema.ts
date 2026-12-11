import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { DietaryTag, SplitMode, StockStatus } from "@/lib/pantry-types";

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

export const houseMembers = pgTable("house_members", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  room: text("room").notNull(),
  avatarInitials: text("avatar_initials").notNull(),
  dietary: text("dietary").$type<DietaryTag>().notNull().default("none"),
  isAwayThisWeek: boolean("is_away_this_week").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const batchItems = pgTable("batch_items", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").$type<StockStatus>().notNull().default("running_low"),
  splitMode: text("split_mode").$type<SplitMode>().notNull().default("all_home"),
  optedInMemberIds: jsonb("opted_in_member_ids")
    .$type<string[]>()
    .notNull()
    .default([]),
  addedByMemberId: text("added_by_member_id").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const batchOrders = pgTable("batch_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceCode: text("reference_code").notNull(),
  totalEur: numeric("total_eur", { precision: 10, scale: 2 }).notNull(),
  activeMemberCount: integer("active_member_count").notNull(),
  summaryText: text("summary_text").notNull(),
  confirmedByMemberId: text("confirmed_by_member_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
