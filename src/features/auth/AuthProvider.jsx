import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { deleteAccount, refresh, SignedOutError, signInWithGoogle, signOut, subscribe } from "./session.js";

const AuthContext = createContext(null);

const signedInAs = (user) => (user ? { status: "signedIn", user } : { status: "signedOut", user: null });

// Who is signed in, for the whole app. status is loading | unreachable | signedOut | signedIn.
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null });

  // Picks up the session of an earlier visit.
  const restore = useCallback(() => {
    setState({ status: "loading", user: null });
    refresh().catch((error) => {
      if (error instanceof SignedOutError) return;
      console.warn("could not restore the session", error);
      setState({ status: "unreachable", user: null });
    });
  }, []);

  useEffect(() => {
    const unsubscribe = subscribe((user) => setState(signedInAs(user)));
    restore();
    return unsubscribe;
  }, [restore]);

  // Signing in has two steps, so the login screen can greet the user in between.
  const enter = useCallback((user) => setState(signedInAs(user)), []);

  const auth = useMemo(
    () => ({ ...state, restore, signInWithGoogle, enter, signOut, deleteAccount }),
    [state, restore, enter],
  );
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
