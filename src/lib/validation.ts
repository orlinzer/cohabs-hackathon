import { z } from "zod";

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address.")),
  password: z.string().min(1, "Password is required."),
});

export const updateRoleSchema = z.object({
  userId: z.uuid("Invalid user ID."),
  role: z.enum(["member", "admin"]),
});

export const deleteUserSchema = z.object({
  userId: z.uuid("Invalid user ID."),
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
