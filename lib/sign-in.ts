// How "Continue with Google" opens: phones leave the page for Google and come back (a redirect),
// computers use a popup. Phones block popups, and may drop the page behind one, losing the sign-in.

/** Google returns to this domain (authDomain in lib/firebase.ts). A redirect only works from it. */
export const AUTH_DOMAIN = "ezhupira.in";

/** What to tell the reader when signing in fails; null if they just closed or cancelled it. */
export function signInProblem(err: unknown): string | null {
  const { code, message } = err as { code?: string; message?: string };
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null;
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "Sign-in isn't enabled for this website address yet.";
  }
  // Firebase's own messages are for developers.
  return code?.startsWith("auth/") || !message ? "Sign-in didn't finish. Please try again." : message;
}

const PENDING = "ezh-google-redirect";

export const canRedirect = () => window.location.hostname === AUTH_DOMAIN;

export function prefersRedirect() {
  const { userAgent, maxTouchPoints } = navigator;
  // iPads call themselves a Mac, but no Mac has a touch screen.
  return canRedirect() && (/Android|iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1));
}

/** Remembers, for this tab, that we left for Google, so the page we return to finishes signing in. */
export function markRedirect(pending: boolean) {
  try {
    if (pending) sessionStorage.setItem(PENDING, "1");
    else sessionStorage.removeItem(PENDING);
  } catch {
    // No storage: Firebase needs it too, and will say so.
  }
}

/** True once after coming back from Google. */
export function takeRedirect() {
  try {
    const pending = sessionStorage.getItem(PENDING) === "1";
    sessionStorage.removeItem(PENDING);
    return pending;
  } catch {
    return false;
  }
}
