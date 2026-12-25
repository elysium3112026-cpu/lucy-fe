export const API_URL = import.meta.env.VITE_LUCY_API_URL || "http://127.0.0.1:8000";
export const STREAM_URL = `${API_URL.replace(/^http/, "ws")}/v1/stream`; // https becomes wss
export const PROTOCOL_VERSION = 1;
export const USER_ID_KEY = "lucy-user-id";
export const SPEECH_LANGUAGE = "en-US";
// Lucy's voice: the first of these that the browser has, else its default.
export const VOICE_NAMES = ["Samantha", "Microsoft Aria", "Microsoft Jenny", "Microsoft Zira", "Google US English"];
export const VOICE_PITCH = 1.1;

export const RECONNECT_BASE_MS = 500;
export const RECONNECT_MAX_MS = 15000;

// Close codes after which the client must not reconnect.
export const FINAL_CLOSE_MESSAGES = {
  4003: "Lucy's server does not accept connections from this web address.",
  4009: "Lucy is now open in another tab or window.",
};

export const ERROR_MESSAGES = {
  bad_message: "Lucy could not read that message.",
  text_too_long: "That was too long. Try something shorter.",
  rate_limited: "Too many messages. Wait a little and try again.",
  model_unavailable: "Lucy could not answer. Say it again.",
  reply_incomplete: "Lucy's reply was cut off.",
  turn_interrupted: "Lucy's reply was interrupted. Say it again.",
};
