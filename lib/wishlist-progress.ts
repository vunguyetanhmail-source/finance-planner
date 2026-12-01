// Keep the raw percentage for future milestone checks; do not round it up.
export function calculateWishlistProgress(balance: number, cost: number) {
  if (!Number.isFinite(balance) || !Number.isFinite(cost) || cost <= 0) {
    throw new RangeError("A finite balance and a positive finite cost are required.");
  }
  return Math.min(100, Math.max(0, (balance / cost) * 100));
}
