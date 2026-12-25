import { useState } from "react";
import Call from "./component/Call.jsx";
import Login from "./component/Login.jsx";

const SIGNED_IN_KEY = "lucy-signed-in";

// Placeholder sign-in: it only remembers, for this tab, that the form was sent. It protects nothing.
export default function App() {
  const [signedIn, setSignedIn] = useState(() => sessionStorage.getItem(SIGNED_IN_KEY) === "yes");

  const signIn = () => {
    sessionStorage.setItem(SIGNED_IN_KEY, "yes");
    setSignedIn(true);
  };
  const signOut = () => {
    sessionStorage.removeItem(SIGNED_IN_KEY);
    setSignedIn(false);
  };

  return signedIn ? <Call onSignOut={signOut} /> : <Login onSignIn={signIn} />;
}
