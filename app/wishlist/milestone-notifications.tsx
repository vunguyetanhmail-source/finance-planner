"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { MilestoneResult } from "../../lib/wishlist-milestones";
import { claimWishlistMilestones } from "./milestone-actions";

export default function MilestoneNotifications({ refreshKey }: { refreshKey: string }) {
  const request = useRef<{ key: string; promise: Promise<MilestoneResult> } | null>(null);
  const shown = useRef(new Set<string>());
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const key = `${refreshKey}:${retry}`;
    // Reuse the in-flight request across Strict Mode's setup/cleanup cycle.
    if (request.current?.key !== key) {
      request.current = { key, promise: claimWishlistMilestones() };
    }
    void request.current.promise.then(result => {
      if (!active) return;
      if (result.status === "error") { setError(result.message); return; }
      setError("");
      for (const notification of result.notifications) {
        if (shown.current.has(notification.id)) continue;
        shown.current.add(notification.id);
        toast.success(`Mục tiêu “${notification.name}” đã đạt mốc ${notification.milestone}%!`, {
          id: notification.id, duration: 7000,
        });
      }
    }).catch(() => {
      if (active) setError("Chưa kiểm tra được mốc tiết kiệm. Cậu có thể thử lại.");
    });
    // Do not display a late result after sign-out/navigation unmounts this user menu.
    return () => { active = false; };
  }, [refreshKey, retry]);

  return error ? (
    <div role="alert" className="w-full text-sm text-red-700">
      <p>{error}</p>
      <button type="button" onClick={() => setRetry(value => value + 1)}
        className="mt-1 rounded underline focus-visible:outline-2 focus-visible:outline-offset-4">Thử lại</button>
    </div>
  ) : null;
}
