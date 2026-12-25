import { useEffect, useState } from "react";
import Avatar from "./Avatar.jsx";
import { useVoiceChat } from "../voice/useVoiceChat.js";

const EMOTION_BY_STATE = { listening: "LISTENING", thinking: "THINKING" };
const STATE_LABELS = { connecting: "Connecting…", listening: "Listening", thinking: "Thinking…", speaking: "Speaking" };

function useCallTime(running) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setSeconds(0);
    if (!running) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

// The video-call screen.
export default function Call({ onSignOut }) {
  const v = useVoiceChat();
  const inCall = v.status === "on";
  const speaking = v.agentState === "speaking";
  const time = useCallTime(inCall);
  const stateEmotion = EMOTION_BY_STATE[v.agentState];
  const emotion = stateEmotion || v.reply?.emotion?.toUpperCase() || "IDLE";
  const face = stateEmotion ? null : v.reply?.face; // exact expression from the backend, if it sent one

  return (
    <main className="app">
      <section className="call">
        <div className="room" aria-hidden="true" />
        <Avatar emotion={emotion} speaking={speaking} pose={face} />

        <header className="call-top">
          <strong>Lucy</strong>
          <span className="meta">{inCall ? `${STATE_LABELS[v.agentState] || ""} · ${time}` : "Not in a call"}</span>
        </header>

        <button className="sign-out" onClick={onSignOut}>Sign out</button>

        <div className="call-bottom">
          {v.error && <p className="err">{v.error}</p>}
          {inCall && v.reply?.response && <p className="subtitle">{v.reply.response}</p>}
          {inCall && v.transcript && <p className="caption">You: {v.transcript}</p>}
          <button className={inCall ? "end" : "start"} onClick={inCall ? v.stop : v.start}>
            {inCall ? "End call" : "Start call"}
          </button>
        </div>
      </section>
    </main>
  );
}
