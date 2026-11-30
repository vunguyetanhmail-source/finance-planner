import { describe, expect, it } from "vitest";

import { MAX_TRANSACTION_AMOUNT, transactionSchema } from "./transaction-validation";

const validInput = {
  type: "EXPENSE",
  amount: "50000",
  description: "Ăn trưa",
  category: "FOOD",
  date: "2026-11-29",
};

describe("transactionSchema", () => {
  it("parses VND and trims the description", () => {
    const result = transactionSchema.parse({ ...validInput, description: "  Ăn trưa  " });
    expect(result.amount).toBe(50_000);
    expect(result.description).toBe("Ăn trưa");
  });

  it.each(["0", "-1", "1.5", "abc", "", " ", "Infinity", "2147483648"])(
    "rejects invalid amount %j",
    (amount) => expect(transactionSchema.safeParse({ ...validInput, amount }).success).toBe(false),
  );

  it.each(["1", String(MAX_TRANSACTION_AMOUNT)])("accepts integer boundary %s", (amount) => {
    expect(transactionSchema.safeParse({ ...validInput, amount }).success).toBe(true);
  });

  it.each(["", "   ", "a".repeat(121)])("rejects invalid description %j", (description) => {
    expect(transactionSchema.safeParse({ ...validInput, description }).success).toBe(false);
  });

  it("accepts a 120-character description", () => {
    expect(transactionSchema.safeParse({ ...validInput, description: "a".repeat(120) }).success).toBe(true);
  });

  it("rejects an unrecognized transaction type", () => {
    expect(transactionSchema.safeParse({ ...validInput, type: "TRANSFER" }).success).toBe(false);
  });

  it("rejects an unrecognized category", () => {
    expect(transactionSchema.safeParse({ ...validInput, category: "UNKNOWN" }).success).toBe(false);
  });

  it("accepts income with an investment category", () => {
    expect(transactionSchema.safeParse({ ...validInput, type: "INCOME", category: "INVESTMENT" }).success).toBe(true);
  });

  it.each(["", "29/11/2026", "2026-02-30", "2026-02-29", "2026-13-01"])(
    "rejects invalid calendar date %j",
    (date) => expect(transactionSchema.safeParse({ ...validInput, date }).success).toBe(false),
  );

  it("accepts leap day", () => {
    expect(transactionSchema.safeParse({ ...validInput, date: "2028-02-29" }).success).toBe(true);
  });

  it("stores the selected day at midnight in Vietnam", () => {
    const result = transactionSchema.parse(validInput);
    expect(result.date.toISOString()).toBe("2026-11-28T17:00:00.000Z");
    expect(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(result.date)).toBe("2026-11-29");
  });

  it("does not accept an owner supplied in the input", () => {
    const result = transactionSchema.parse({ ...validInput, userId: "someone-else" });
    expect(result).not.toHaveProperty("userId");
  });
});
