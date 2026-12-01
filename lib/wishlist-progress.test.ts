import { describe, expect, it } from "vitest";
import { calculateWishlistProgress } from "./wishlist-progress";

describe("wishlist progress from the current balance", () => {
  it.each([
    [-4000, 10000, 0], [0, 10000, 0], [2500, 10000, 25],
    [5000, 10000, 50], [7500, 10000, 75], [10000, 10000, 100], [20000, 10000, 100],
  ])("balance %i and cost %i give %i percent", (balance, cost, expected) => {
    expect(calculateWishlistProgress(balance, cost)).toBe(expected);
  });
  it("does not round up to an unearned milestone", () => {
    expect(calculateWishlistProgress(4999, 10000)).toBeLessThan(50);
  });
  it.each([0, -1, NaN, Infinity])("rejects invalid target cost %s", cost => {
    expect(() => calculateWishlistProgress(1000, cost)).toThrow(RangeError);
  });
  it("rejects a non-finite balance", () => {
    expect(() => calculateWishlistProgress(NaN, 1000)).toThrow(RangeError);
  });
});
