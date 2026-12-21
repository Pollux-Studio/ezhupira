"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api, ApiError, type User } from "@/lib/api";
import { signInProblem, takeRedirect } from "@/lib/sign-in";

type SessionState = {
  /** undefined while loading, null when signed out. */
  user: User | null | undefined;
  setUser: (user: User | null) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Why the sign-in that just came back from Google didn't work, if it didn't. */
  signInError: string | null;
};

const SessionContext = createContext<SessionState | null>(null);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tries again when the connection drops or the server hiccups, which is common on phones. */
async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  for (const delay of [700, 2000]) {
    try {
      return await call();
    } catch (err) {
      if (err instanceof ApiError && err.status !== 0 && err.status < 500) throw err; // a real answer
      await wait(delay);
    }
  }
  return call();
}

/** Trades Firebase's proof of who this is for our own session cookie. */
export const signInWithToken = (idToken: string) =>
  withRetry(() => api<{ user: User }>("/auth/firebase", { body: { idToken } })).then((r) => r.user);

/** Finishes a sign-in that left the page for Google. Null if they came back without choosing an account. */
async function finishRedirect(): Promise<User | null> {
  const { redirectIdToken } = await import("@/lib/firebase");
  const idToken = await Promise.race([
    redirectIdToken(),
    wait(20_000).then(() => {
      throw new Error("Google took too long to answer. Please try again.");
    }),
  ]);
  return idToken ? signInWithToken(idToken) : null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null | undefined>(undefined);
  const [signInError, setSignInError] = useState<string | null>(null);
  // Goes up on every sign-in and sign-out, so a slower "who am I?" answer from before can't undo it.
  const changes = useRef(0);
  const started = useRef(false);

  const setUser = useCallback((next: User | null) => {
    changes.current++;
    setUserState(next);
  }, []);

  const refresh = useCallback(async () => {
    const before = changes.current;
    let found: User | null = null;
    try {
      found = (await withRetry(() => api<{ user: User }>("/auth/me"))).user;
    } catch (err) {
      // 401 = signed out. If the server can't be reached at all, show signed out rather than hang.
      if (!(err instanceof ApiError) || err.status !== 401) console.warn(err);
    }
    if (changes.current === before) setUserState(found);
  }, []);

  const signOut = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  }, [setUser]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      if (takeRedirect()) {
        // `user` stays undefined ("loading") meanwhile, so no page asks them to sign in again.
        try {
          const signedIn = await finishRedirect();
          if (signedIn) return setUser(signedIn);
        } catch (err) {
          console.warn("Google sign-in:", err);
          setSignInError(signInProblem(err));
        }
      }
      await refresh();
    })();
  }, [refresh, setUser]);

  return <SessionContext.Provider value={{ user, setUser, refresh, signOut, signInError }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
