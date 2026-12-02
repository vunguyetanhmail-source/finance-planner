import type { Category } from "../generated/prisma/enums";

// A category keeps the same color when its amount or rank changes.
export const expenseColors: Record<Category, string> = {
  FOOD: "#1d4ed8", TRANSPORT: "#c2410c", ENTERTAINMENT: "#7e22ce", SHOPPING: "#be185d",
  BILLS: "#047857", SALARY: "#0e7490", INVESTMENT: "#854d0e", OTHER: "#475569",
};
