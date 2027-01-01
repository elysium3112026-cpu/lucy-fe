import { DEFAULT_CHARACTER } from "../characters/index.js";
import { AuthProvider, useAuth } from "../features/auth/AuthProvider.jsx";
import LoginPage from "../features/auth/LoginPage.jsx";
import Splash from "../features/auth/Splash.jsx";
import CallPage from "../features/call/CallPage.jsx";
import FaceLab from "../features/lab/FaceLab.jsx";

// http://localhost:5173/?lab opens the sliders for tuning expressions, in development only.
const FACE_LAB = import.meta.env.DEV && new URLSearchParams(window.location.search).has("lab");

function Screen() {
  const { status, user, restore } = useAuth();
  const character = DEFAULT_CHARACTER; // a character picker would choose this
  if (status === "loading" || status === "unreachable") return <Splash unreachable={status === "unreachable"} onRetry={restore} />;
  // the key ends the call if another account has signed in from another tab
  return user ? <CallPage key={user.id} character={character} /> : <LoginPage character={character} />;
}

export default function App() {
  if (FACE_LAB) return <FaceLab character={DEFAULT_CHARACTER} />;
  return (
    <AuthProvider>
      <Screen />
    </AuthProvider>
  );
}
