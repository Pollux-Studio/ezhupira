"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "@/components/auth/session";
import { StoryButton } from "@/components/stamp-share";
import { api, type Order } from "@/lib/api";

const ENDED: Order["status"][] = ["cancelled", "failed", "refunded"];

/**
 * The Pre-order button (`children`), or "Share to your story" for a signed-in reader who has
 * already pre-ordered this book. Visitors and anyone we can't check see the Pre-order button.
 */
export function PreorderOrShare({ bookSlug, children }: { bookSlug: string; children: ReactNode }) {
  const { user } = useSession();
  const [stamp, setStamp] = useState<{ userId: string; token: string } | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api<{ orders: Order[] }>("/orders/mine").then(
      ({ orders }) => {
        const token = orders.find((o) => o.bookSlug === bookSlug && o.stampToken && !ENDED.includes(o.status))?.stampToken;
        if (!cancelled) setStamp(token ? { userId, token } : null);
      },
      () => {}, // the Pre-order button stays
    );
    return () => {
      cancelled = true;
    };
  }, [userId, bookSlug]);

  // Checked against the user, so it goes away on signing out.
  if (!stamp || stamp.userId !== userId) return children;
  return (
    <div className="mx-auto w-full max-w-sm space-y-2 md:mx-0">
      <StoryButton token={stamp.token} label="Share to your story" />
    </div>
  );
}
