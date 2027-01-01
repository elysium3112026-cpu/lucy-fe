// The signed-in session. The access token lives only in this module's memory; the refresh token is an
// HttpOnly cookie that the server replaces on every use, and reusing an old one signs the user out.
// So everything that reads or changes the cookie takes the same lock, shared by all tabs.
import { API_URL } from "../../app/config.js";
import { ApiError, request } from "../../app/request.js";
import { AUTH_CHANNEL, AUTH_URL, EXPIRY_MARGIN_MS, MIN_REFRESH_DELAY_MS, REFRESH_LOCK, REFRESH_RETRY_MS } from "./constants.js";

export class SignedOutError extends Error {
  constructor() {
    super("You are signed out.");
    this.name = "SignedOutError";
  }
}

let token = null;
let expiresAt = 0;
let timer = null;
let pending = null; // the refresh that is running
let epoch = 0; // goes up on sign-out, so a late refresh cannot sign back in
const listeners = new Set();
const channel = new BroadcastChannel(AUTH_CHANNEL);

// listener(user) is called when the session is refreshed, and with null when it ends.
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const emit = (user) => listeners.forEach((listener) => listener(user));

const withLock = (task) => navigator.locks.request(REFRESH_LOCK, task);

function refreshLater(delay) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    refresh().catch((error) => {
      if (error instanceof SignedOutError) return;
      console.warn("could not refresh the session, trying again", error);
      refreshLater(REFRESH_RETRY_MS);
    });
  }, delay);
}

function adopt({ access_token, expires_in }) {
  token = access_token;
  expiresAt = Date.now() + expires_in * 1000;
  refreshLater(Math.max(MIN_REFRESH_DELAY_MS, expires_in * 1000 - EXPIRY_MARGIN_MS));
}

function end() {
  epoch += 1;
  token = null;
  expiresAt = 0;
  clearTimeout(timer);
  emit(null);
}

function endEverywhere() {
  end();
  channel.postMessage("signed-out");
}
channel.onmessage = end;

// Gets a new access token with the cookie. Throws SignedOutError if there is no session.
export function refresh() {
  pending ??= withLock(async () => {
    const started = epoch;
    const session = await request(`${AUTH_URL}/refresh`, { method: "POST" });
    if (epoch !== started) throw new SignedOutError();
    adopt(session);
    emit(session.user);
  })
    .catch((error) => {
      if (error.status !== 401) throw error;
      end();
      throw new SignedOutError();
    })
    .finally(() => (pending = null));
  return pending;
}

// A token that is good for a while yet. `rejected` is one the server refused, which forces a new one.
export async function accessToken(rejected) {
  if (!token || token === rejected || expiresAt - Date.now() < EXPIRY_MARGIN_MS) await refresh();
  return token;
}

// Returns the user.
export function signInWithGoogle(credential) {
  return withLock(async () => {
    const session = await request(`${AUTH_URL}/google`, { method: "POST", body: { credential } });
    adopt(session);
    return session.user;
  });
}

export async function signOut() {
  await withLock(() => request(`${AUTH_URL}/logout`, { method: "POST" }));
  endEverywhere();
}

async function authorized(url, options) {
  const used = await accessToken();
  try {
    return await request(url, { ...options, token: used });
  } catch (error) {
    if (error.status !== 401) throw error;
    return request(url, { ...options, token: await accessToken(used) });
  }
}

// The conversations go first: if that fails, the account stays, so the user can try again.
export async function deleteAccount() {
  await authorized(`${API_URL}/v1/me/data`, { method: "DELETE" });
  try {
    await authorized(`${AUTH_URL}/me`, { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    throw new ApiError(error.status, `Your conversations were deleted, but your account was not. ${error.message}`);
  }
  endEverywhere();
}
