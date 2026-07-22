import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PASSWORD = "Password123!"; // same password for all seeded accounts, for demo/testing only

async function main() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  const users: { name: string; email: string; role: Role }[] = [
    { name: "Admin User", email: "admin@erp-crm.test", role: "ADMIN" },
    { name: "Sales User", email: "sales@erp-crm.test", role: "SALES" },
    { name: "Warehouse User", email: "warehouse@erp-crm.test", role: "WAREHOUSE" },
    { name: "Accounts User", email: "accounts@erp-crm.test", role: "ACCOUNTS" },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  console.log("✅ Seeded users. Login credentials (all roles use the same password):");
  users.forEach((u) => console.log(`   ${u.role.padEnd(10)} -> ${u.email}`));
  console.log(`   Password for all: ${SEED_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
