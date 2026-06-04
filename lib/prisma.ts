import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// const prisma = new PrismaClient({ adapter });
console.log(process.env.DATABASE_URL);
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// 1. Initialize a native pg Connection Pool using your environment URL
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// 2. Wrap it inside the Prisma PostgreSQL Driver Adapter
const adapter = new PrismaPg(pool);
// 3. Pass the adapter to the PrismaClient constructor as required by Prisma 7+
export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;