import { PrismaClient } from "@prisma/client";

// Prevent multiple PrismaClient instances in dev (hot reload) by caching on globalThis
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    transactionOptions: {
      maxWait: 15000, // max time to wait to acquire a transaction slot
      timeout: 15000, // max time the transaction itself can run
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
