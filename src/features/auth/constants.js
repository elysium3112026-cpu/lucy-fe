// The auth service is on the page's own address: Caddy in production, the Vite proxy in development.
export const AUTH_URL = "/auth/v1";
export const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

export const REFRESH_LOCK = "lucy-auth-refresh"; // one refresh at a time, across tabs
export const AUTH_CHANNEL = "lucy-auth"; // tells the other tabs about a sign-out
export const EXPIRY_MARGIN_MS = 60_000; // refresh this long before the access token expires
export const MIN_REFRESH_DELAY_MS = 10_000;
export const REFRESH_RETRY_MS = 15_000;
