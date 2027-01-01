import { useCallback, useEffect, useRef, useState } from "react";
import { accessToken } from "../auth/session.js";
import { ERROR_MESSAGES, SPEECH_LANGUAGE, STREAM_URL } from "./constants.js";
import { readPose } from "../avatar/poses.js";
import { createSpeaker } from "./speaker.js";
import { createStreamClient } from "./streamClient.js";
import { userId } from "./userId.js";

// Takes turns: listen for one sentence, send its text over /v1/stream/fe, speak the reply sentence
// by sentence as it arrives, listen again. The mic is off while Lucy speaks, so she doesn't hear herself.
// A change of character applies from the next call.
export function useVoiceChat(character) {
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
      const { turn, client, recognition, speaker } = session;
      if (turn) {
        if (!turn.ended) client.send({ type: "cancel", turn_id: turn.id });
        client.send({ type: "spoken", turn_id: turn.id, count: turn.said });
      }
      client.close();
      recognition?.abort();
      speaker.stop();
    }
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
      // turn: { id, text, sentences, audio, next, said, speaking, ended }; sentences and audio go together
      const session = { client: null, recognition: null, turn: null, speaker: createSpeaker(character.voice) };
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
        session.turn = { id, text, sentences: [], audio: [], next: 0, said: 0, speaking: false, ended: false };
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
          const index = turn.next++;
          turn.speaking = true;
          setAgentState("speaking");
          session.speaker.say(turn.sentences[index], turn.audio[index], (said) => {
            if (!active() || session.turn !== turn) return;
            if (said) turn.said += 1;
            turn.speaking = false;
            speakNext();
          });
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
            turn.audio.push(message.audio);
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
      session.speaker.unlock();
      session.client = createStreamClient({
        url: `${STREAM_URL}?character=${encodeURIComponent(character.id)}`,
        robotId: userId(),
        getToken: accessToken,
        onReady,
        onMessage,
        onDown,
        onClosed: fail,
      });
    },
    [stop, character],
  );

  useEffect(() => stop, [stop]);

  const mouth = useCallback(() => sessionRef.current?.speaker.mouth() ?? null, []);

  return { status, agentState, transcript, reply, error, mouth, start, stop };
}
