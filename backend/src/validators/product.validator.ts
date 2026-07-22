import { z } from "zod";

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Product name is required"),
    sku: z.string().min(1, "SKU is required"),
    category: z.string().optional(),
    unitPrice: z.number().nonnegative("Unit price must be >= 0"),
    currentStock: z.number().int().nonnegative().optional(),
    minStockAlert: z.number().int().nonnegative().optional(),
    location: z.string().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
});

export const stockMovementSchema = z.object({
  body: z.object({
    quantity: z.number().int().positive("Quantity must be a positive integer"),
    movementType: z.enum(["IN", "OUT"]),
    reason: z.string().min(1, "Reason is required"),
  }),
});

export const listProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    category: z.string().optional(),
    lowStockOnly: z.string().optional(),
  }),
  body: z.object({}).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
export type StockMovementInput = z.infer<typeof stockMovementSchema>["body"];
