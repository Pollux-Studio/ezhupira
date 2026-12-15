"use client";

import { useCallback, useEffect, useState } from "react";
import { Confetti } from "@/components/orders/confetti";
import { afterPreloader } from "@/components/signature-preloader";

/** The cover painting's colours: kumkum red, marigold, saree orange, leaf green, lotus white. */
const COLORS = ["#D51C39", "#D51C39", "#F2B705", "#F07A1A", "#6E8B2E", "#FFFFFF"];

/**
 * One burst of confetti when the book announcement page opens, after the signature preloader
 * has gone (so it isn't hidden behind it). Skipped for reduced motion (inside Confetti).
 */
export function AnnouncementConfetti() {
  const [on, setOn] = useState(false);
  useEffect(() => afterPreloader(() => setOn(true)), []);
  const done = useCallback(() => setOn(false), []);
  return on ? <Confetti colors={COLORS} onDone={done} /> : null;
}
