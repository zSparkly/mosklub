import { expect, it } from "vitest";
import { fromRow } from "./matches";

it("uses the permanent database match number even when the saved state is older", () => {
  const row = { number: 42, state: { id: "uuid", number: 7 } };
  expect(fromRow(row).number).toBe(42);
  expect(fromRow({ number: 43, state: { id: "uuid" } }).number).toBe(43);
  expect(row.state.number).toBe(7);
});
