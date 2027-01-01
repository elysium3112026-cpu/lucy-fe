import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider.jsx";
import "./account.css";

// The signed-in user's button, with sign out and account deletion. onBeforeDelete ends the call,
// so nothing new is saved while the conversations are being deleted.
export default function AccountMenu({ onBeforeDelete }) {
  const { user, signOut, deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [noPicture, setNoPicture] = useState(false);
  const rootRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  useEffect(() => {
    if (confirming) dialogRef.current.showModal();
  }, [confirming]);

  // On success the app moves to the login screen, so there is nothing to reset.
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (problem) {
      console.warn("account action failed", problem);
      setError(problem.message);
      setBusy(false);
    }
  };

  const name = user.name || user.email;

  return (
    <div className="account" ref={rootRef}>
      <button
        className="account-button"
        aria-label={`Account: ${name}`}
        aria-expanded={open}
        onClick={() => {
          setError("");
          setOpen(!open);
        }}
      >
        {user.picture && !noPicture ? (
          <img src={user.picture} alt="" referrerPolicy="no-referrer" onError={() => setNoPicture(true)} />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </button>

      {open && (
        <div className="account-menu">
          <strong>{name}</strong>
          <span>{user.email}</span>
          {error && <p className="account-error" role="alert">{error}</p>}
          <button disabled={busy} onClick={() => run(signOut)}>Sign out</button>
          <button
            className="account-danger"
            disabled={busy}
            onClick={() => {
              setError("");
              setOpen(false);
              setConfirming(true);
            }}
          >
            Delete my account
          </button>
        </div>
      )}

      {confirming && (
        <dialog
          ref={dialogRef}
          className="account-confirm"
          aria-labelledby="account-confirm-title"
          onCancel={(event) => busy && event.preventDefault()}
          onClose={() => setConfirming(false)}
        >
          <h2 id="account-confirm-title">Delete your account?</h2>
          <p>This deletes your account and your saved conversations. It cannot be undone.</p>
          {error && <p className="account-error" role="alert">{error}</p>}
          <div>
            <button autoFocus disabled={busy} onClick={() => dialogRef.current.close()}>Cancel</button>
            <button
              className="account-delete"
              disabled={busy}
              onClick={() => {
                onBeforeDelete();
                run(deleteAccount);
              }}
            >
              {busy ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
