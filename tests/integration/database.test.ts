import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/prisma-client";

const db = createPrismaClient();

afterAll(async () => {
  await db.$disconnect();
});

describe("database connection", () => {
  it("connects to the test database, never the dev database", async () => {
    const rows = await db.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
    expect(rows[0].name).toBe("boilerpass_test");
  });
});
