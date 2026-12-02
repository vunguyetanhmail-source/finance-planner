ALTER TABLE "WishlistItem"
ADD COLUMN "lastNotifiedMilestone" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "WishlistItem"
ADD CONSTRAINT "WishlistItem_lastNotifiedMilestone_check"
CHECK ("lastNotifiedMilestone" IN (0, 50, 75, 100));
