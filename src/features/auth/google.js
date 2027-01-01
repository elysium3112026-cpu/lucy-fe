// Google Identity Services: the "Continue with Google" button.
import { request } from "../../app/request.js";
import { AUTH_URL, GOOGLE_SCRIPT_URL } from "./constants.js";

let library = null;
let initialized = false;
let handler = null; // of the button on screen; Google is initialised only once

function loadLibrary() {
  library ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_SCRIPT_URL;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => {
      library = null; // the next try loads it again
      script.remove();
      reject(new Error("Could not load Google sign-in. Check your connection or content blocker."));
    };
    document.head.append(script);
  });
  return library;
}

// Draws the button into `element`. onCredential(idToken) is called when the user has chosen an account.
export async function showGoogleButton(element, onCredential) {
  const [config] = await Promise.all([request(`${AUTH_URL}/config`), loadLibrary()]);
  handler = onCredential;
  if (!initialized) {
    window.google.accounts.id.initialize({
      client_id: config.google_client_id,
      callback: ({ credential }) => handler(credential),
    });
    initialized = true;
  }
  element.replaceChildren();
  window.google.accounts.id.renderButton(element, {
    theme: "outline",
    size: "large",
    text: "continue_with",
    logo_alignment: "center",
    width: Math.min(element.clientWidth, 400), // 400 is Google's limit
  });
}
