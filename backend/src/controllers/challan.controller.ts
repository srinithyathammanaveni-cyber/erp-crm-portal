import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/ApiError";
import { generateChallanNumber } from "../utils/challanNumber";
import { CreateChallanInput, UpdateChallanInput } from "../validators/challan.validator";

// Shared helper: builds challan item rows with a PRODUCT SNAPSHOT
// (name, sku, unitPrice captured at this moment) rather than only storing productId.
async function buildSnapshotItems(
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number }[]
) {
  const productIds = items.map((i) => i.productId);
  const products = await tx.product.findMany({ where: { id: { in: productIds } } });

  const productMap = new Map(products.map((p) => [p.id, p]));

  return items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) {
      throw ApiError.badRequest(`Product not found: ${item.productId}`);
    }
    return {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      unitPrice: product.unitPrice,
      quantity: item.quantity,
    };
  });
}

// POST /api/challans
// Creates a challan as Draft (default) or Confirmed directly.
// If Confirmed, stock is deducted immediately as part of the same transaction.
export async function createChallan(req: Request, res: Response) {
  const { customerId, items, status } = req.body as CreateChallanInput;
  const targetStatus = status || "DRAFT";

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) {
    throw ApiError.badRequest("Customer not found");
  }

  const challan = await prisma.$transaction(async (tx) => {
    const snapshotItems = await buildSnapshotItems(tx, items);
    const totalQuantity = snapshotItems.reduce((sum, i) => sum + i.quantity, 0);
    const challanNumber = await generateChallanNumber(tx);

    const createdChallan = await tx.challan.create({
      data: {
        challanNumber,
        customerId,
        totalQuantity,
        status: "DRAFT", // always created as Draft first; confirmed below if requested
        createdById: req.user!.userId,
        items: { create: snapshotItems },
      },
      include: { items: true, customer: true },
    });

    if (targetStatus === "CONFIRMED") {
      return deductStockAndConfirm(tx, createdChallan.id, req.user!.userId);
    }

    return createdChallan;
  });

  res.status(201).json({ success: true, data: challan });
}

// Shared core logic: deducts stock for every item on a Draft challan and flips it to Confirmed.
// Rolls back the whole transaction (no partial deductions) if any item has insufficient stock.
async function deductStockAndConfirm(tx: Prisma.TransactionClient, challanId: string, userId: string) {
  const existing = await tx.challan.findUnique({ where: { id: challanId }, include: { items: true } });
  if (!existing) {
    throw ApiError.notFound("Challan not found");
  }

  for (const item of existing.items) {
    const product = await tx.product.findUnique({ where: { id: item.productId } });
    if (!product) {
      throw ApiError.badRequest(`Product no longer exists: ${item.productName}`);
    }
    const newStock = product.currentStock - item.quantity;
    if (newStock < 0) {
      throw ApiError.badRequest(
        `Insufficient stock for "${product.name}" (SKU: ${product.sku}). ` +
          `Available: ${product.currentStock}, requested: ${item.quantity}.`
      );
    }
    await tx.product.update({ where: { id: product.id }, data: { currentStock: newStock } });
    await tx.stockMovement.create({
      data: {
        productId: product.id,
        quantity: item.quantity,
        movementType: "OUT",
        reason: `Sales challan ${existing.challanNumber} confirmed`,
        createdById: userId,
      },
    });
  }

  return tx.challan.update({
    where: { id: existing.id },
    data: { status: "CONFIRMED" },
    include: { items: true, customer: true },
  });
}

// GET /api/challans?page=&limit=&status=&customerId=
export async function listChallans(req: Request, res: Response) {
  const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt((req.query.limit as string) || "10", 10), 1), 100);
  const status = req.query.status as string | undefined;
  const customerId = req.query.customerId as string | undefined;

  const where: Prisma.ChallanWhereInput = {
    ...(status ? { status: status as any } : {}),
    ...(customerId ? { customerId } : {}),
  };

  const [total, challans] = await prisma.$transaction([
    prisma.challan.count({ where }),
    prisma.challan.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true, businessName: true } }, items: true },
    }),
  ]);

  res.json({
    success: true,
    data: challans,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/challans/:id
export async function getChallan(req: Request, res: Response) {
  const challan = await prisma.challan.findUnique({
    where: { id: req.params.id },
    include: {
      customer: true,
      items: { include: { product: { select: { name: true, sku: true } } } },
      createdBy: { select: { name: true, email: true } },
    },
  });

  if (!challan) {
    throw ApiError.notFound("Challan not found");
  }

  res.json({ success: true, data: challan });
}

// PATCH /api/challans/:id  (only allowed while status = DRAFT)
export async function updateChallan(req: Request, res: Response) {
  const { customerId, items } = req.body as UpdateChallanInput;

  const challan = await prisma.$transaction(async (tx) => {
    const existing = await tx.challan.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw ApiError.notFound("Challan not found");
    }
    if (existing.status !== "DRAFT") {
      throw ApiError.badRequest("Only Draft challans can be edited");
    }

    let updateData: Prisma.ChallanUpdateInput = {};

    if (items) {
      const snapshotItems = await buildSnapshotItems(tx, items);
      await tx.challanItem.deleteMany({ where: { challanId: existing.id } });
      updateData.items = { create: snapshotItems };
      updateData.totalQuantity = snapshotItems.reduce((sum, i) => sum + i.quantity, 0);
    }
    if (customerId) {
      updateData.customer = { connect: { id: customerId } };
    }

    return tx.challan.update({
      where: { id: existing.id },
      data: updateData,
      include: { items: true, customer: true },
    });
  });

  res.json({ success: true, data: challan });
}

// POST /api/challans/:id/confirm
// Transitions Draft -> Confirmed and deducts stock. Fails cleanly (whole transaction rolls back)
// if ANY item has insufficient stock, so partial deductions never happen.
export async function confirmChallan(req: Request, res: Response) {
  const challan = await prisma.$transaction(async (tx) => {
    const existing = await tx.challan.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw ApiError.notFound("Challan not found");
    }
    if (existing.status !== "DRAFT") {
      throw ApiError.badRequest(`Only Draft challans can be confirmed (current status: ${existing.status})`);
    }
    return deductStockAndConfirm(tx, existing.id, req.user!.userId);
  });

  res.json({ success: true, data: challan });
}

// POST /api/challans/:id/cancel
// Draft -> Cancelled: no stock impact (was never deducted).
// Confirmed -> Cancelled: restores (reverses) the previously deducted stock.
export async function cancelChallan(req: Request, res: Response) {
  const challan = await prisma.$transaction(async (tx) => {
    const existing = await tx.challan.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!existing) {
      throw ApiError.notFound("Challan not found");
    }
    if (existing.status === "CANCELLED") {
      throw ApiError.badRequest("Challan is already cancelled");
    }

    if (existing.status === "CONFIRMED") {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            movementType: "IN",
            reason: `Sales challan ${existing.challanNumber} cancelled (stock restored)`,
            createdById: req.user!.userId,
          },
        });
      }
    }

    return tx.challan.update({ where: { id: existing.id }, data: { status: "CANCELLED" } });
  });

  res.json({ success: true, data: challan });
}
