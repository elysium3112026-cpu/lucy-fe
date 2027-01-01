import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { session } from "./session.js";

const AuthContext = createContext(null);

// Who is signed in, for the whole app. Placeholder: signIn checks nothing, so it protects nothing.
// Real authentication replaces signIn and signOut here; the screens only use useAuth().
export function AuthProvider({ children }) {
  const [signedIn, setSignedIn] = useState(session.exists);

  const signIn = useCallback(() => {
    session.save();
    setSignedIn(true);
  }, []);
  const signOut = useCallback(() => {
    session.clear();
    setSignedIn(false);
  }, []);

  const auth = useMemo(() => ({ signedIn, signIn, signOut }), [signedIn, signIn, signOut]);
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
