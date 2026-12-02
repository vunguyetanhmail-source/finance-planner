import { describe, expect, it } from "vitest";
import { getNewWishlistMilestones } from "./wishlist-milestones";

describe("new wishlist milestones", () => {
  it.each([
    [-100, 0, []], [0, 0, []], [4999, 0, []], [5000, 0, [50]],
    [7499, 50, []], [7500, 50, [75]], [9999, 75, []], [10000, 75, [100]],
    [20000, 0, [50, 75, 100]], [8000, 0, [50, 75]],
    [3000, 75, []], [8000, 75, []], [10000, 100, []],
  ])("balance %s with saved milestone %s gives %j", (balance, saved, expected) => {
    expect(getNewWishlistMilestones(balance, 10000, saved)).toEqual(expected);
  });
  it("preserves milestone history after cost changes", () => {
    expect(getNewWishlistMilestones(8000, 20000, 75)).toEqual([]);
    expect(getNewWishlistMilestones(8000, 8000, 75)).toEqual([100]);
  });
  it("does not use a rounded display percentage to claim a milestone", () => {
    expect(getNewWishlistMilestones(99999, 200000, 0)).toEqual([]);
  });
  it.each([0, -1, NaN, Infinity])("rejects invalid cost %s", cost => {
    expect(() => getNewWishlistMilestones(100, cost, 0)).toThrow(RangeError);
  });
  it("rejects corrupt saved milestone data", () => {
    expect(() => getNewWishlistMilestones(100, 100, 60)).toThrow(RangeError);
  });
});
