import { Prisma } from "@prisma/client";

// Generates a challan number like CH-20260721-0007
// Must be called INSIDE a transaction (tx) to avoid race conditions on the counter.
export async function generateChallanNumber(tx: Prisma.TransactionClient): Promise<string> {
  const today = new Date();
  const datePart = today.toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD

  const countToday = await tx.challan.count({
    where: {
      createdAt: {
        gte: new Date(today.setHours(0, 0, 0, 0)),
        lt: new Date(today.setHours(23, 59, 59, 999)),
      },
    },
  });

  const sequence = String(countToday + 1).padStart(4, "0");
  return `CH-${datePart}-${sequence}`;
}
