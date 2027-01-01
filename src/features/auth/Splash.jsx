import "./login.css";

// Shown while the session of an earlier visit is being restored.
export default function Splash({ unreachable, onRetry }) {
  return (
    <main className="splash" aria-live="polite">
      <p>{unreachable ? "Could not reach the server." : "One moment…"}</p>
      {unreachable && <button onClick={onRetry}>Try again</button>}
    </main>
  );
}
