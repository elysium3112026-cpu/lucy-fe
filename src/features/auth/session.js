const SIGNED_IN_KEY = "lucy-signed-in";

// Remembers the sign-in for this tab only.
export const session = {
  exists: () => sessionStorage.getItem(SIGNED_IN_KEY) === "yes",
  save: () => sessionStorage.setItem(SIGNED_IN_KEY, "yes"),
  clear: () => sessionStorage.removeItem(SIGNED_IN_KEY),
};
