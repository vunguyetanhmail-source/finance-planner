"use server";

import { requireUser } from "../../lib/dal";
import { prisma } from "../../lib/prisma";
import { getNewWishlistMilestones, type MilestoneNotification, type MilestoneResult } from "../../lib/wishlist-milestones";

// Called from the mounted client, never during server rendering or prefetching.
// The client cannot choose the owner, balance, target, or milestones to mark.
export async function claimWishlistMilestones(): Promise<MilestoneResult> {
  const user = await requireUser();
  try {
    const notifications = await prisma.$transaction(async tx => {
      const groups = await tx.transaction.groupBy({
        by: ["type"], where: { userId: user.id }, _sum: { amount: true },
      });
      const income = groups.find(group => group.type === "INCOME")?._sum.amount ?? 0;
      const expense = groups.find(group => group.type === "EXPENSE")?._sum.amount ?? 0;
      const items = await tx.wishlistItem.findMany({
        where: { userId: user.id }, orderBy: { id: "asc" },
        select: { id: true, name: true, cost: true, lastNotifiedMilestone: true },
      });
      const claimed: MilestoneNotification[] = [];
      for (const item of items) {
        const reached = getNewWishlistMilestones(income - expense, item.cost, item.lastNotifiedMilestone);
        const highest = reached.at(-1);
        if (highest === undefined) continue;
        // Compare-and-set: one request wins, stale/concurrent requests return no toast.
        const result = await tx.wishlistItem.updateMany({
          where: { id: item.id, userId: user.id, cost: item.cost, lastNotifiedMilestone: item.lastNotifiedMilestone },
          data: { lastNotifiedMilestone: highest },
        });
        if (result.count === 1) {
          for (const milestone of reached) {
            claimed.push({ id: `${item.id}:${milestone}`, name: item.name, milestone });
          }
        }
      }
      return claimed;
    });
    return { status: "success", notifications };
  } catch {
    return { status: "error", message: "Chưa kiểm tra được mốc tiết kiệm. Cậu có thể thử lại." };
  }
}
