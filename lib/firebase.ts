// Firebase Auth, used only for "Continue with Google". Firebase proves who the user is; the
// API server then sets its own session cookie, so the Firebase session is dropped right away.
// These config values are public identifiers (they ship to every browser), not secrets.
import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, getRedirectResult, inMemoryPersistence, setPersistence, signInWithPopup, signInWithRedirect, signOut, type User } from "firebase/auth";
import { AUTH_DOMAIN } from "@/lib/sign-in";

const firebaseConfig = {
  apiKey: "AIzaSyBtfYHYNA_l1yyWqUL4NGwmaYjreEOK81M",
  // Our own domain, so Google says "continue to ezhupira.in". next.config.ts passes /__/auth to Firebase.
  authDomain: AUTH_DOMAIN,
  projectId: "ezhupira",
  storageBucket: "ezhupira.firebasestorage.app",
  messagingSenderId: "351058896286",
  appId: "1:351058896286:web:ddf3127948e758bff5e28f",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
// Nothing persisted in the browser: the API's httpOnly cookie is the real session.
const ready = setPersistence(auth, inMemoryPersistence);

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

async function takeToken(user: User) {
  const token = await user.getIdToken();
  await signOut(auth);
  return token;
}

/** Opens Google's account picker in a popup and returns a Firebase ID token for the API to verify. */
export async function googleIdToken() {
  await ready;
  return takeToken((await signInWithPopup(auth, provider)).user);
}

/** Leaves this page for Google's account picker, which returns to the same address (see lib/sign-in.ts). */
export async function goToGoogle() {
  await ready;
  await signInWithRedirect(auth, provider);
}

/** After goToGoogle has come back: the Firebase ID token, or null if no account was chosen. */
export async function redirectIdToken() {
  await ready;
  const result = await getRedirectResult(auth);
  return result && takeToken(result.user);
}
