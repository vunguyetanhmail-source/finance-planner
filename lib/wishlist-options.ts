import type { Priority } from "../generated/prisma/enums";

export const priorityLabels: Record<Priority, string> = {
  HIGH: "Cao",
  MEDIUM: "Trung bình",
  LOW: "Thấp",
};
