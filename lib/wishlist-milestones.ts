import { calculateWishlistProgress } from "./wishlist-progress";

export const wishlistMilestones = [50, 75, 100] as const;
export type WishlistMilestone = (typeof wishlistMilestones)[number];
export type MilestoneNotification = { id: string; name: string; milestone: WishlistMilestone };
export type MilestoneResult =
  | { status: "success"; notifications: MilestoneNotification[] }
  | { status: "error"; message: string };

export function getNewWishlistMilestones(balance: number, cost: number, lastNotified: number): WishlistMilestone[] {
  if (![0, ...wishlistMilestones].includes(lastNotified)) {
    throw new RangeError("Invalid saved wishlist milestone.");
  }
  const progress = calculateWishlistProgress(balance, cost);
  return wishlistMilestones.filter(milestone => milestone > lastNotified && progress >= milestone);
}
