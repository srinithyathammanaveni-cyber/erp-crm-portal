"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
const SEED_PASSWORD = "Password123!"; // same password for all seeded accounts, for demo/testing only
async function main() {
    const passwordHash = await bcryptjs_1.default.hash(SEED_PASSWORD, 10);
    const users = [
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
//# sourceMappingURL=seed.js.map