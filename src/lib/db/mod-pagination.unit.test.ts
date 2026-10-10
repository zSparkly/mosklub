import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { modQueue } from "./queries";

function fakeDb() {
  const findMany = vi.fn().mockResolvedValue([]);
  return { findMany, db: { match: {
    groupBy: vi.fn().mockResolvedValue([
      { status: "COMPLETED", _count: { _all: 65 } },
      { status: "CANCELLED", _count: { _all: 7 } },
    ]), findMany,
  } } as unknown as PrismaClient };
}

it("pages the complete history without status or map exclusions", async () => {
  const { db, findMany } = fakeDb();
  const result = await modQueue(db, 2, "ALL");
  expect(result.pagination).toEqual({ page: 2, totalPages: 3, total: 72 });
  expect(findMany.mock.calls[1][0]).toMatchObject({ where: {}, skip: 30, take: 30 });
});

it("clamps invalid pages and filters the selected status", async () => {
  const { db, findMany } = fakeDb();
  expect((await modQueue(db, 999, "COMPLETED")).pagination.page).toBe(3);
  expect(findMany.mock.calls[1][0]).toMatchObject({ where: { status: "COMPLETED" }, skip: 60 });
  expect((await modQueue(db, NaN, "CANCELLED")).pagination.page).toBe(1);
});
