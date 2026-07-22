import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/ApiError";
import { CreateProductInput, UpdateProductInput, StockMovementInput } from "../validators/product.validator";

// POST /api/products
export async function createProduct(req: Request, res: Response) {
  const data = req.body as CreateProductInput;

  const product = await prisma.product.create({
    data: {
      name: data.name,
      sku: data.sku,
      category: data.category || null,
      unitPrice: new Prisma.Decimal(data.unitPrice),
      currentStock: data.currentStock ?? 0,
      minStockAlert: data.minStockAlert ?? 0,
      location: data.location || null,
    },
  });

  res.status(201).json({ success: true, data: product });
}

// GET /api/products?page=&limit=&search=&category=&lowStockOnly=true
export async function listProducts(req: Request, res: Response) {
  const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt((req.query.limit as string) || "10", 10), 1), 100);
  const search = (req.query.search as string) || "";
  const category = req.query.category as string | undefined;
  const lowStockOnly = req.query.lowStockOnly === "true";

  const where: Prisma.ProductWhereInput = {
    ...(category ? { category } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, allMatching] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" } }),
  ]);

  // low-stock filter compares two columns on the same row, so it's applied in JS
  // after fetching (Postgres field-to-field comparison via Prisma requires a raw query,
  // this keeps it simple and readable for the assignment's scale of data).
  const filtered = lowStockOnly
    ? allMatching.filter((p) => p.currentStock <= p.minStockAlert)
    : allMatching;

  const paged = filtered.slice((page - 1) * limit, (page - 1) * limit + limit);

  res.json({
    success: true,
    data: paged,
    pagination: {
      page,
      limit,
      total: lowStockOnly ? filtered.length : total,
      totalPages: Math.ceil((lowStockOnly ? filtered.length : total) / limit),
    },
  });
}

// GET /api/products/:id
export async function getProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: {
      stockMovements: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { createdBy: { select: { name: true } } },
      },
    },
  });

  if (!product) {
    throw ApiError.notFound("Product not found");
  }

  res.json({ success: true, data: product });
}

// PATCH /api/products/:id
export async function updateProduct(req: Request, res: Response) {
  const data = req.body as UpdateProductInput;
  const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    throw ApiError.notFound("Product not found");
  }

  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: {
      ...data,
      unitPrice: data.unitPrice !== undefined ? new Prisma.Decimal(data.unitPrice) : undefined,
      // currentStock is intentionally NOT editable directly here —
      // it must only change via the /stock-movements endpoint so the log stays accurate.
      currentStock: undefined,
    },
  });

  res.json({ success: true, data: product });
}

// POST /api/products/:id/stock-movements
// Records a stock IN/OUT movement and updates the product's currentStock atomically.
export async function recordStockMovement(req: Request, res: Response) {
  const { quantity, movementType, reason } = req.body as StockMovementInput;

  const result = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: req.params.id } });
    if (!product) {
      throw ApiError.notFound("Product not found");
    }

    const newStock =
      movementType === "IN" ? product.currentStock + quantity : product.currentStock - quantity;

    if (newStock < 0) {
      throw ApiError.badRequest(
        `Insufficient stock. Current stock is ${product.currentStock}, cannot remove ${quantity}.`
      );
    }

    const updatedProduct = await tx.product.update({
      where: { id: product.id },
      data: { currentStock: newStock },
    });

    const movement = await tx.stockMovement.create({
      data: {
        productId: product.id,
        quantity,
        movementType,
        reason,
        createdById: req.user!.userId,
      },
    });

    return { product: updatedProduct, movement };
  });

  res.status(201).json({ success: true, data: result });
}
