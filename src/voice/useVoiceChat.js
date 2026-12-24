import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL, CHAT_PATH, SPEECH_LANGUAGE, USER_ID_KEY } from "./constants.js";

// A random id kept by the browser, so Lucy remembers this visitor.
function userId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

// Takes turns: listen for one sentence, send its text to /v2/chat, speak the reply, listen again.
// The mic is off while Lucy speaks, so she doesn't hear herself.
export function useVoiceChat() {
  const [status, setStatus] = useState("off"); // off | on
  const [agentState, setAgentState] = useState(""); // listening | thinking | speaking
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState(null); // { intent, emotion, response }
  const [error, setError] = useState("");
  const sessionRef = useRef(null); // the running conversation; replaced or cleared to cancel it

  const stop = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    session?.abort.abort();
    session?.recognition?.abort();
    window.speechSynthesis?.cancel();
    setStatus("off");
    setAgentState("");
  }, []);

  const start = useCallback(
    () => {
      if (sessionRef.current) return;
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition || !window.speechSynthesis) {
        setError("This browser has no speech support. Try Chrome or Safari.");
        return;
      }
      const session = { abort: new AbortController(), recognition: null };
      sessionRef.current = session;
      const active = () => sessionRef.current === session;
      const fail = (message) => {
        stop();
        setError(message);
      };

      const speak = (text) => {
        setAgentState("speaking");
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LANGUAGE;
        session.utterance = utterance; // keeps it alive until onend fires
        utterance.onend = utterance.onerror = () => active() && listen();
        window.speechSynthesis.speak(utterance);
      };

      const ask = async (text) => {
        setAgentState("thinking");
        try {
          const res = await fetch(`${API_URL}${CHAT_PATH}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ robot_id: userId(), text }),
            signal: session.abort.signal,
          });
          if (!active()) return;
          if (!res.ok) throw new Error(`chat request failed (${res.status})`);
          const data = await res.json();
          if (!active()) return;
          setReply(data);
          speak(data.response);
        } catch (err) {
          if (!active()) return;
          console.error("chat failed", err);
          fail(err.message);
        }
      };

      const listen = () => {
        const recognition = new Recognition();
        recognition.lang = SPEECH_LANGUAGE;
        recognition.interimResults = true;
        let heard = "";
        recognition.onresult = (event) => {
          const results = Array.from(event.results);
          const text = results.map((r) => r[0].transcript).join("");
          setTranscript(text);
          if (results.every((r) => r.isFinal)) heard = text.trim();
        };
        recognition.onerror = (event) => {
          if (event.error === "no-speech" || event.error === "aborted") return;
          console.error("speech recognition failed", event.error);
          if (active()) fail(`Speech recognition failed (${event.error}).`);
        };
        recognition.onend = () => {
          if (!active()) return;
          if (heard) ask(heard);
          else listen(); // silence: keep waiting
        };
        session.recognition = recognition;
        setAgentState("listening");
        recognition.start();
      };

      setError("");
      setStatus("on");
      // Some browsers only allow speech later if the first call comes from a click.
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
      listen();
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { status, agentState, transcript, reply, error, start, stop };
}
