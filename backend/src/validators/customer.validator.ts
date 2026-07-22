import { z } from "zod";

const customerTypeEnum = z.enum(["RETAIL", "WHOLESALE", "DISTRIBUTOR"]);
const customerStatusEnum = z.enum(["LEAD", "ACTIVE", "INACTIVE"]);

export const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required"),
    mobile: z.string().min(6, "Valid mobile number is required"),
    email: z.string().email().optional().or(z.literal("")).optional(),
    businessName: z.string().optional(),
    gstNumber: z.string().optional(),
    customerType: customerTypeEnum,
    address: z.string().optional(),
    status: customerStatusEnum.optional(),
    followUpDate: z.string().datetime().optional().or(z.string().optional()),
    notes: z.string().optional(),
  }),
});

export const updateCustomerSchema = z.object({
  body: createCustomerSchema.shape.body.partial(),
});

export const addFollowUpNoteSchema = z.object({
  body: z.object({
    note: z.string().min(1, "Note text is required"),
  }),
});

export const listCustomersQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    status: customerStatusEnum.optional(),
    customerType: customerTypeEnum.optional(),
  }),
  body: z.object({}).optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>["body"];
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>["body"];
