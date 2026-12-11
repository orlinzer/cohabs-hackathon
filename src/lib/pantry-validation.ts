import { z } from "zod";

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
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99).default(1),
  status: stockStatusSchema.default("running_low"),
  splitMode: splitModeSchema.default("all_home"),
  optedInMemberIds: z.array(z.string().min(1)).default([]),
  addedByMemberId: z.string().min(1),
});

export const updateBatchItemSchema = z
  .object({
    quantity: z.number().int().min(1).max(99).optional(),
    status: stockStatusSchema.optional(),
    splitMode: splitModeSchema.optional(),
    optedInMemberIds: z.array(z.string().min(1)).optional(),
  })
  .refine(
    (data) =>
      data.quantity !== undefined ||
      data.status !== undefined ||
      data.splitMode !== undefined ||
      data.optedInMemberIds !== undefined,
    "Provide at least one field to update.",
  );

export const createOrderSchema = z.object({
  confirmedByMemberId: z.string().min(1),
});
