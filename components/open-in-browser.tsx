"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The browsers built into Instagram, Threads ("Barcelona") and Facebook. */
const IN_APP = /Instagram|Barcelona|FBAN|FBAV|FB_IAB/i;
const TRIED = "ezh-left-in-app-browser";

type Phone = "android" | "ios";

function inAppPhone(): Phone | null {
  const ua = navigator.userAgent;
  if (!IN_APP.test(ua)) return null;
  return /Android/i.test(ua) ? "android" : /iPhone|iPad|iPod/i.test(ua) ? "ios" : null;
}

/** This page's address in the form that makes the phone open its real browser. */
function externalUrl(phone: Phone) {
  const { protocol, host, pathname, search, href } = window.location;
  const scheme = protocol.slice(0, -1);
  // iPhone: Safari. There's no way to know if Chrome is installed there.
  if (phone === "ios") return `x-safari-${scheme}://${host}${pathname}${search}`;
  return `intent://${host}${pathname}${search}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

/** True the first time in this browser window, so a failed jump can't repeat forever. */
function firstTry() {
  try {
    if (sessionStorage.getItem(TRIED)) return false;
    sessionStorage.setItem(TRIED, "1");
    return true;
  } catch {
    return false;
  }
}

const never = () => () => {};

/**
 * Links tapped in Instagram open in its own built-in browser, where Google refuses to sign anyone
 * in, so nobody could pre-order. This moves the reader to Chrome (Safari on iPhone) by itself, and
 * leaves a bar with a button for when Instagram stops the jump. Does nothing in a normal browser.
 */
export function OpenInBrowser() {
  const phone = useSyncExternalStore(never, inAppPhone, () => null);

  useEffect(() => {
    if (phone && firstTry()) window.location.href = externalUrl(phone);
  }, [phone]);

  if (!phone) return null;
  const browser = phone === "android" ? "Chrome" : "Safari";
  return (
    <aside aria-label={`Open in ${browser}`} className="fixed inset-x-0 bottom-0 z-[100] border-t bg-background p-4 text-center shadow-lg">
      <p className="text-sm font-medium">Open this page in {browser} to sign in and pre-order.</p>
      {/* The address is read on tap: it changes as the reader moves around the site. */}
      <button type="button" onClick={() => (window.location.href = externalUrl(phone))} className={cn(buttonVariants({ size: "lg" }), "mt-3 h-11 w-full max-w-sm gap-2 text-base")}>
        <ExternalLink aria-hidden />
        Open in {browser}
      </button>
      <p className="mt-2 text-xs text-muted-foreground">Nothing happened? Tap the ••• menu at the top, then “Open in external browser”.</p>
    </aside>
  );
}
