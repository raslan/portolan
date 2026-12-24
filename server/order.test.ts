import { expect, test } from "vitest";
import { newOrders } from "./order.ts";

test("a link fits between two that were given the same key while machines were apart", () => {
  const wanted = [
    { id: "a", order: "a0" },
    { id: "b", order: "a1" },
    { id: "moved", order: "a2" },
    { id: "c", order: "a1" },
  ];
  const orders = new Map([...wanted, ...newOrders(wanted, "moved")].map((r) => [r.id, r.order]));
  const sorted = [...orders].sort(([, x], [, y]) => (x < y ? -1 : 1)).map(([id]) => id);
  expect(sorted).toEqual(["a", "b", "moved", "c"]);
  expect(new Set(orders.values()).size).toBe(4);
});
