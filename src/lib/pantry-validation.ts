import { z } from "zod";

export const categorySchema = z.enum([
  "Kitchen Basics",
  "Coffee & Drinks",
  "Cleaning & Home",
  "Fresh Shared",
]);

export const dietaryTagSchema = z.enum([
  "vegan",
  "vegetarian",
  "pescetarian",
  "none",
]);

export const stockStatusSchema = z.enum(["in_stock", "running_low", "out"]);

export const splitModeSchema = z.enum(["all_home", "opt_in"]);

export const updateMemberSchema = z
  .object({
    isAwayThisWeek: z.boolean().optional(),
    dietary: dietaryTagSchema.optional(),
  })
  .refine(
    (data) =>
      data.isAwayThisWeek !== undefined || data.dietary !== undefined,
    "Provide at least one field to update.",
  );

export const addBatchItemSchema = z.object({
  houseId: z.string().min(1).default("maison-louise"),
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99).default(1),
  status: stockStatusSchema.default("running_low"),
  splitMode: splitModeSchema.default("all_home"),
  optedInMemberIds: z.array(z.string().min(1)).default([]),
  addedByMemberId: z.string().min(1),
  isRecurring: z.boolean().default(false),
});

export const updateBatchItemSchema = z
  .object({
    quantity: z.number().int().min(1).max(99).optional(),
    status: stockStatusSchema.optional(),
    splitMode: splitModeSchema.optional(),
    optedInMemberIds: z.array(z.string().min(1)).optional(),
    isRecurring: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.quantity !== undefined ||
      data.status !== undefined ||
      data.splitMode !== undefined ||
      data.optedInMemberIds !== undefined ||
      data.isRecurring !== undefined,
    "Provide at least one field to update.",
  );

export const createOrderSchema = z.object({
  houseId: z.string().min(1).default("maison-louise"),
  confirmedByMemberId: z.string().min(1),
});

export const createCustomProductSchema = z.object({
  name: z.string().trim().min(2).max(100),
  brand: z.string().trim().min(1).max(60).default("House Pick"),
  store: z.string().trim().min(1).max(40).default("Delhaize"),
  category: categorySchema.default("Kitchen Basics"),
  unit: z.string().trim().min(1).max(30).default("1 pc"),
  priceEur: z.number().positive().max(999),
  imageUrl: z.string().trim().url().optional(),
  dietaryTags: z.array(dietaryTagSchema).default([]),
  isStaple: z.boolean().default(false),
});

export const updateProductSchema = z
  .object({
    priceEur: z.number().positive().max(999).optional(),
    isStaple: z.boolean().optional(),
    category: categorySchema.optional(),
  })
  .refine(
    (data) =>
      data.priceEur !== undefined ||
      data.isStaple !== undefined ||
      data.category !== undefined,
    "Provide at least one field to update.",
  );

export const createHouseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(80),
  nextBatchCutoff: z.string().trim().min(2).max(40).default("Sunday 18:00"),
  deliveryFeeEur: z.number().min(0).max(50).default(5.95),
});

export const joinHouseSchema = z.object({
  inviteCode: z.string().trim().min(3).max(32),
  name: z.string().trim().min(2).max(60),
  room: z.string().trim().min(1).max(30).default("Room 1"),
  dietary: dietaryTagSchema.default("none"),
});

export const adminUserPatchSchema = z
  .object({
    userId: z.uuid().optional(),
    role: z.enum(["member", "admin"]).optional(),
    linkMemberId: z.string().min(1).optional(),
    linkUserId: z.uuid().nullable().optional(),
    assignHouseUserId: z.uuid().optional(),
    houseId: z.string().trim().min(1).max(60).optional(),
  })
  .refine(
    (data) =>
      (data.userId !== undefined && data.role !== undefined) ||
      data.linkMemberId !== undefined ||
      (data.assignHouseUserId !== undefined && data.houseId !== undefined),
    "Provide role update, house assignment, or member link fields.",
  );
