import { useEffect, useRef, useState } from "react";
import { backdropOf } from "../../characters/index.js";
import Avatar from "../avatar/Avatar.jsx";
import { useAuth } from "./AuthProvider.jsx";
import { showGoogleButton } from "./google.js";
import "./login.css";

const WELCOME_MS = 1100; // the character smiles before the call screen opens

// She looks over at the button while you are on it.
const LOOKING = { head: { yaw: 0.5, pitch: -0.2 }, leftEye: { x: 0.7, y: 0.2 }, rightEye: { x: 0.7, y: 0.2 }, lips: { smile: 0.6 } };

export default function LoginPage({ character }) {
  const { signInWithGoogle, enter } = useAuth();
  const [user, setUser] = useState(null); // set once Google sign-in has worked
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState("");
  const [buttonFailed, setButtonFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const buttonRef = useRef(null);

  useEffect(() => {
    let gone = false;
    const signIn = async (credential) => {
      setBusy(true);
      setError("");
      try {
        const signedIn = await signInWithGoogle(credential);
        if (!gone) setUser(signedIn);
      } catch (problem) {
        console.warn("sign-in failed", problem);
        if (gone) return;
        setError(problem.status === 401 ? "Google sign-in was not accepted. Try again." : problem.message);
        setBusy(false);
      }
    };
    showGoogleButton(buttonRef.current, signIn).catch((problem) => {
      console.warn("could not show the Google button", problem);
      if (gone) return;
      setError(problem.message);
      setButtonFailed(true);
    });
    return () => {
      gone = true;
    };
  }, [attempt, signInWithGoogle]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => enter(user), WELCOME_MS);
    return () => clearTimeout(timer);
  }, [user, enter]);

  const retry = () => {
    setError("");
    setButtonFailed(false);
    setAttempt((count) => count + 1);
  };

  return (
    <main className={`login${user ? " login-done" : ""}`} style={{ background: backdropOf(character) }}>
      <div className="login-stage">
        <Avatar character={character} emotion={user ? "HAPPY" : "IDLE"} pose={looking && !user ? LOOKING : null} />
      </div>

      <section className="login-panel">
        <div className="login-content">
          <h1>{user ? "There you are." : `${character.name} is ready to talk.`}</h1>
          <p className="login-lead" aria-live="polite">
            {user ? `Calling ${character.name}…` : busy ? "Signing you in…" : "Sign in to start your call."}
          </p>

          {error && <p className="login-error" role="alert">{error}</p>}
          {/* Google draws into this; it stays mounted so a retry can draw again */}
          <div
            ref={buttonRef}
            className="login-google"
            hidden={busy || buttonFailed}
            onPointerEnter={() => setLooking(true)}
            onPointerLeave={() => setLooking(false)}
          />
          {buttonFailed && <button className="login-retry" onClick={retry}>Try again</button>}
        </div>
      </section>
    </main>
  );
}
