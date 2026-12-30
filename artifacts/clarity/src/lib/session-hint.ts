const SESSION_KEY = "clarity_session";
const ITEMS_KEY = "clarity_items";

/**
 * Whether this browser should open straight to its own saved tasks while
 * Firebase is still confirming the sign-in. This is only a display hint: cloud
 * access still needs a real Firebase user.
 *
 * Browsers from before this hint existed have no stored value, so saved tasks
 * stand in for it the first time.
 */
export function shouldOpenLocally(storedHint: string | null, savedItems: string | null): boolean {
  if (storedHint === "in") return true;
  if (storedHint !== null) return false;
  return savedItems !== null && savedItems !== "[]";
}

export function expectsSession(): boolean {
  try {
    return shouldOpenLocally(localStorage.getItem(SESSION_KEY), localStorage.getItem(ITEMS_KEY));
  } catch {
    return false;
  }
}

export function rememberSession(signedIn: boolean): void {
  try {
    localStorage.setItem(SESSION_KEY, signedIn ? "in" : "out");
  } catch {
    // Without storage, Clarity simply waits for Firebase as before.
  }
}
