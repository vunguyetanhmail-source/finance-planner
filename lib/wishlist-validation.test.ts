import { describe, expect, it } from "vitest";
import { MAX_WISHLIST_COST, wishlistSchema } from "./wishlist-validation";

const valid = { name: "Laptop", cost: "1000000", priority: "HIGH" };
describe("wishlist server validation", () => {
  it("trims names, converts VND to integer and removes a client owner", () => {
    expect(wishlistSchema.parse({ ...valid, name: " Laptop ", userId: "forged" }))
      .toEqual({ name: "Laptop", cost: 1000000, priority: "HIGH" });
  });
  it.each(["", "0", "-1", "1.5", "abc", String(MAX_WISHLIST_COST + 1)])("rejects cost %j before reaching PostgreSQL", cost => {
    expect(wishlistSchema.safeParse({ ...valid, cost }).success).toBe(false);
  });
  it("accepts the PostgreSQL Int upper limit", () => {
    expect(wishlistSchema.parse({ ...valid, cost: String(MAX_WISHLIST_COST) }).cost).toBe(MAX_WISHLIST_COST);
  });
  it.each(["", "   ", "x".repeat(121)])("rejects an invalid target name", name => {
    expect(wishlistSchema.safeParse({ ...valid, name }).success).toBe(false);
  });
  it("rejects an unknown priority", () => {
    expect(wishlistSchema.safeParse({ ...valid, priority: "URGENT" }).success).toBe(false);
  });
});
