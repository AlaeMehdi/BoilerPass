import "server-only";
import { createPrismaClient } from "./prisma-client";

type Client = ReturnType<typeof createPrismaClient>;

// Reuse one client per server instance (and across hot reloads in development).
const globalForPrisma = globalThis as unknown as { prisma?: Client };

/**
 * Returns the shared database client, creating it on first use. Created lazily so a missing
 * DATABASE_URL only fails the actions that need the database (the waitlist), not every server
 * action in the same module (the quiz).
 */
export function getDb(): Client {
  globalForPrisma.prisma ??= createPrismaClient();
  return globalForPrisma.prisma;
}
