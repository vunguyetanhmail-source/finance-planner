import "server-only";
import { prisma } from "./prisma";

const selection = { id: true, name: true, cost: true, priority: true } as const;

export async function getWishlistItems(userId: string) {
  return prisma.wishlistItem.findMany({
    where: { userId },
    // PostgreSQL enum order is LOW, MEDIUM, HIGH in the existing schema.
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    select: selection,
  });
}

export async function getWishlistItem(userId: string, id: string) {
  return prisma.wishlistItem.findFirst({ where: { id, userId }, select: selection });
}
