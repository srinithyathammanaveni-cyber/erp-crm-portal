import { z } from "zod";

export const challanItemSchema = z.object({
  productId: z.string().uuid("Valid productId is required"),
  quantity: z.number().int().positive("Quantity must be a positive integer"),
});

export const createChallanSchema = z.object({
  body: z.object({
    customerId: z.string().uuid("Valid customerId is required"),
    items: z.array(challanItemSchema).min(1, "At least one product is required"),
    status: z.enum(["DRAFT", "CONFIRMED"]).optional(), // create as Draft by default
  }),
});

export const updateChallanSchema = z.object({
  body: z.object({
    customerId: z.string().uuid().optional(),
    items: z.array(challanItemSchema).min(1).optional(),
  }),
});

export const listChallansQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    status: z.enum(["DRAFT", "CONFIRMED", "CANCELLED"]).optional(),
    customerId: z.string().uuid().optional(),
  }),
  body: z.object({}).optional(),
});

export type CreateChallanInput = z.infer<typeof createChallanSchema>["body"];
export type UpdateChallanInput = z.infer<typeof updateChallanSchema>["body"];
