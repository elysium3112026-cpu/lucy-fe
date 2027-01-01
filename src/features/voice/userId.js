import { USER_ID_KEY } from "./constants.js";

// A random id kept by the browser, so Lucy remembers this visitor.
export function userId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}
