import type { Category, TransactionType } from "../generated/prisma/enums";

export const categoryLabels: Record<Category, string> = {
  FOOD: "Ăn uống",
  TRANSPORT: "Di chuyển",
  ENTERTAINMENT: "Giải trí",
  SHOPPING: "Mua sắm",
  BILLS: "Hóa đơn",
  SALARY: "Lương",
  INVESTMENT: "Đầu tư",
  OTHER: "Khác",
};

export const typeLabels: Record<TransactionType, string> = {
  INCOME: "Thu nhập",
  EXPENSE: "Chi tiêu",
};
