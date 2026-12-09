import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl } from "./database-url";

/** Creates a Prisma client using the node-postgres driver adapter (required by Prisma 7). */
export function createPrismaClient(connectionString = databaseUrl()) {
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
