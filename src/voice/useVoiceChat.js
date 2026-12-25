import { useCallback, useEffect, useRef, useState } from "react";
import { ERROR_MESSAGES, SPEECH_LANGUAGE, STREAM_URL, USER_ID_KEY, VOICE_NAMES, VOICE_PITCH } from "./constants.js";
import { readPose } from "../avatar/poses.js";
import { createStreamClient } from "./streamClient.js";

// A random id kept by the browser, so Lucy remembers this visitor.
function userId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

function lucyVoice() {
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  return VOICE_NAMES.map((name) => voices.find((v) => v.name.startsWith(name))).find(Boolean);
}

// Takes turns: listen for one sentence, send its text over /v1/stream, speak the reply sentence
// by sentence as it arrives, listen again. The mic is off while Lucy speaks, so she doesn't hear herself.
export function useVoiceChat() {
  const [status, setStatus] = useState("off"); // off | on
  const [agentState, setAgentState] = useState(""); // connecting | listening | thinking | speaking
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState(null); // { intent, emotion, face, response }
  const [error, setError] = useState("");
  const sessionRef = useRef(null); // the running conversation; replaced or cleared to cancel it

  const stop = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      const { turn, client, recognition } = session;
      if (turn) {
        if (!turn.ended) client.send({ type: "cancel", turn_id: turn.id });
        client.send({ type: "spoken", turn_id: turn.id, count: turn.said });
      }
      client.close();
      recognition?.abort();
    }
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
      // turn: { id, text, sentences, next, said, speaking, ended }
      const session = { client: null, recognition: null, turn: null, utterance: null };
      sessionRef.current = session;
      const active = () => sessionRef.current === session;
      const fail = (message) => {
        stop();
        setError(message);
      };

      const listen = () => {
        if (session.recognition || session.turn) return;
        if (!session.client.isReady()) return setAgentState("connecting"); // onReady listens
        const recognition = new Recognition();
        const turnId = crypto.randomUUID();
        const current = () => active() && session.recognition === recognition;
        let heard = "";
        let announced = false;
        // Lets the server get ready while the user is still talking.
        const announce = () => {
          if (announced || !current()) return;
          announced = session.client.send({ type: "speech.start", turn_id: turnId });
        };
        recognition.lang = SPEECH_LANGUAGE;
        recognition.interimResults = true;
        recognition.onspeechstart = announce;
        recognition.onresult = (event) => {
          if (!current()) return;
          announce();
          const results = Array.from(event.results);
          const text = results.map((r) => r[0].transcript).join("");
          setTranscript(text);
          if (results.every((r) => r.isFinal)) heard = text.trim();
        };
        recognition.onerror = (event) => {
          if (event.error === "no-speech" || event.error === "aborted") return;
          console.error("speech recognition failed", event.error);
          if (current()) fail(`Speech recognition failed (${event.error}).`);
        };
        recognition.onend = () => {
          if (!current()) return;
          session.recognition = null;
          if (heard) ask(turnId, heard);
          else listen(); // silence: keep waiting
        };
        session.recognition = recognition;
        setAgentState("listening");
        recognition.start();
      };

      const ask = (id, text) => {
        session.turn = { id, text, sentences: [], next: 0, said: 0, speaking: false, ended: false };
        setError("");
        setAgentState("thinking");
        // If the connection is down, onReady sends it.
        session.client.send({ type: "final", turn_id: id, text });
      };

      // Speaks the sentences that have arrived; when the reply is over, reports and listens again.
      const speakNext = () => {
        const turn = session.turn;
        if (!turn || turn.speaking) return;
        if (turn.next < turn.sentences.length) {
          const utterance = new SpeechSynthesisUtterance(turn.sentences[turn.next++]);
          utterance.lang = SPEECH_LANGUAGE;
          const voice = lucyVoice();
          if (voice) utterance.voice = voice;
          utterance.pitch = VOICE_PITCH;
          session.utterance = utterance; // keeps it alive until onend fires
          const after = (said) => () => {
            if (!active() || session.turn !== turn) return;
            turn.said += said;
            turn.speaking = false;
            speakNext();
          };
          utterance.onend = after(1);
          utterance.onerror = after(0);
          turn.speaking = true;
          setAgentState("speaking");
          window.speechSynthesis.speak(utterance);
        } else if (turn.ended) {
          session.client.send({ type: "spoken", turn_id: turn.id, count: turn.said });
          session.turn = null;
          listen();
        } else {
          setAgentState("thinking"); // waiting for the next sentence
        }
      };

      const onMessage = (message) => {
        const turn = session.turn;
        if (message.type === "error" && !message.turn_id) {
          setError(ERROR_MESSAGES[message.code] || message.code);
          return;
        }
        if (!turn || message.turn_id !== turn.id) return;
        const { intent, emotion } = message;
        switch (message.type) {
          case "reply.start":
            setReply({ intent, emotion, face: readPose(message.face), response: turn.sentences.join(" ") });
            return;
          case "reply.sentence":
            if (message.index !== turn.sentences.length) return; // already have it (replayed)
            turn.sentences.push(message.text);
            setReply((previous) => ({ ...previous, response: turn.sentences.join(" ") }));
            break;
          case "reply.done":
            turn.ended = true;
            setReply((previous) => ({ ...previous, intent, emotion, response: message.response }));
            break;
          case "reply.cancelled":
            turn.ended = true;
            break;
          case "error":
            turn.ended = true;
            setError(ERROR_MESSAGES[message.code] || message.code);
            break;
          default:
            return;
        }
        speakNext();
      };

      const onReady = () => {
        setError("");
        const turn = session.turn;
        if (!turn) return listen();
        // The same turn_id, so the server does not answer twice.
        if (!turn.ended) session.client.send({ type: "final", turn_id: turn.id, text: turn.text });
        if (!turn.speaking) setAgentState("thinking");
      };

      const onDown = () => {
        const recognition = session.recognition;
        session.recognition = null;
        recognition?.abort();
        if (!session.turn?.speaking) setAgentState("connecting");
      };

      setError("");
      setStatus("on");
      setAgentState("connecting");
      // Some browsers only allow speech later if the first call comes from a click.
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
      session.client = createStreamClient({
        url: STREAM_URL,
        robotId: userId(),
        onReady,
        onMessage,
        onDown,
        onClosed: fail,
      });
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { status, agentState, transcript, reply, error, start, stop };
}
