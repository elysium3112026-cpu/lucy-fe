import { useState } from "react";
import Call from "./component/Call.jsx";
import FaceLab from "./component/FaceLab.jsx";
import Login from "./component/Login.jsx";

const SIGNED_IN_KEY = "lucy-signed-in";

// Placeholder sign-in: it only remembers, for this tab, that the form was sent. It protects nothing.
// http://localhost:5173/?lab opens the sliders for tuning expressions, in development only.
const FACE_LAB = import.meta.env.DEV && new URLSearchParams(window.location.search).has("lab");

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

  if (FACE_LAB) return <FaceLab />;
  return signedIn ? <Call onSignOut={signOut} /> : <Login onSignIn={signIn} />;
}
