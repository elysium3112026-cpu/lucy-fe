import { useEffect, useState } from "react";
import { backdropOf } from "../../characters/index.js";
import Avatar from "../avatar/Avatar.jsx";
import { useAuth } from "./AuthProvider.jsx";
import "./login.css";

const WELCOME_MS = 1100; // the character smiles before the call screen opens

const SHUT = { open: 0 };
// What the character does while you fill in the form. She does not look at your password.
const POSES = {
  email: { head: { yaw: 0.5, pitch: -0.2 }, leftEye: { x: 0.7, y: 0.2 }, rightEye: { x: 0.7, y: 0.2 }, lips: { smile: 0.4 } },
  password: { head: { yaw: -0.4, pitch: -0.3 }, leftEye: SHUT, rightEye: SHUT, lips: { smile: 0.5 } },
  peek: { head: { yaw: 0.2 }, leftEye: { open: 1, x: 0.6 }, rightEye: SHUT, leftBrow: { raise: 0.8 }, lips: { smile: 0.9 } },
};

// Dummy login: any email and password work, and neither is stored or sent anywhere.
export default function LoginPage({ character }) {
  const { signIn } = useAuth();
  const [focus, setFocus] = useState(null); // email | password
  const [visible, setVisible] = useState(false);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (!welcome) return;
    const timer = setTimeout(signIn, WELCOME_MS);
    return () => clearTimeout(timer);
  }, [welcome]);

  const pose = welcome ? null : POSES[focus === "password" && visible ? "peek" : focus];
  const watch = (name) => ({ onFocus: () => setFocus(name), onBlur: () => setFocus(null) });

  return (
    <main className={`login${welcome ? " login-done" : ""}`} style={{ background: backdropOf(character) }}>
      <div className="login-stage">
        <Avatar character={character} emotion={welcome ? "HAPPY" : "IDLE"} pose={pose} />
      </div>

      <section className="login-panel">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setWelcome(true);
          }}
        >
          <h1>{welcome ? "There you are." : `${character.name} is ready to talk.`}</h1>
          <p className="login-lead">{welcome ? `Calling ${character.name}…` : "Sign in to start your call."}</p>

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="off" placeholder="you@example.com" required disabled={welcome} {...watch("email")} />

          <label htmlFor="password">Password</label>
          <div className="login-password">
            <input id="password" name="password" type={visible ? "text" : "password"} autoComplete="off" required disabled={welcome} {...watch("password")} />
            {/* keeps the field focused, so she peeks instead of opening her eyes */}
            <button type="button" aria-pressed={visible} onMouseDown={(event) => event.preventDefault()} onClick={() => setVisible(!visible)}>
              {visible ? "Hide" : "Show"}
            </button>
          </div>

          <button className="login-submit" disabled={welcome}>Sign in</button>
          <p className="login-note">Demo login: any email and password will do.</p>
        </form>
      </section>
    </main>
  );
}
