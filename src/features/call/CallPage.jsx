import { backdropOf } from "../../characters/index.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import Avatar from "../avatar/Avatar.jsx";
import { useVoiceChat } from "../voice/useVoiceChat.js";
import { useCallTime } from "./useCallTime.js";
import "./call.css";

const EMOTION_BY_STATE = { listening: "LISTENING", thinking: "THINKING" };
const STATE_LABELS = { connecting: "Connecting…", listening: "Listening", thinking: "Thinking…", speaking: "Speaking" };

// The video-call screen.
export default function CallPage({ character }) {
  const { signOut } = useAuth();
  const v = useVoiceChat(character);
  const inCall = v.status === "on";
  const speaking = v.agentState === "speaking";
  const time = useCallTime(inCall);
  const stateEmotion = EMOTION_BY_STATE[v.agentState];
  const emotion = stateEmotion || v.reply?.emotion?.toUpperCase() || "IDLE";
  const face = stateEmotion ? null : v.reply?.face; // exact expression from the backend, if it sent one

  return (
    <main className="app">
      <section className="call">
        <div className="room" style={{ background: backdropOf(character) }} aria-hidden="true" />
        <Avatar character={character} emotion={emotion} speaking={speaking} mouth={v.mouth} pose={face} />

        <header className="call-top">
          <strong>{character.name}</strong>
          <span className="meta">{inCall ? `${STATE_LABELS[v.agentState] || ""} · ${time}` : "Not in a call"}</span>
        </header>

        <button className="sign-out" onClick={signOut}>Sign out</button>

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
