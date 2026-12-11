import { useCallback, useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, createAudioAnalyser } from "livekit-client";
import { AGENT_STATE_ATTRIBUTE, API_URL, TOKEN_PATH, TRANSCRIPTION_TOPIC, USER_ID_KEY } from "./constants.js";

function userId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

// Joins a LiveKit room: publishes the mic and plays the agent's voice. The agent decides
// when a sentence has ended and when it has been interrupted.
export function useLiveKit() {
  const [status, setStatus] = useState("off"); // off | connecting | on
  const [agentState, setAgentState] = useState(""); // initializing | listening | thinking | speaking
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const roomRef = useRef(null);
  const analyserRef = useRef(null);

  const stop = useCallback(() => {
    const room = roomRef.current;
    roomRef.current = null;
    analyserRef.current?.cleanup();
    analyserRef.current = null;
    room?.disconnect();
    setStatus("off");
    setAgentState("");
  }, []);

  const start = useCallback(async () => {
    if (roomRef.current) return;
    setStatus("connecting");
    setError("");
    const room = new Room({
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    roomRef.current = room;

    room.on(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind !== Track.Kind.Audio) return;
      document.body.appendChild(track.attach());
      analyserRef.current?.cleanup();
      analyserRef.current = createAudioAnalyser(track);
    });
    room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()));
    room.on(RoomEvent.ParticipantAttributesChanged, (changed) => {
      if (AGENT_STATE_ATTRIBUTE in changed) setAgentState(changed[AGENT_STATE_ATTRIBUTE]);
    });
    room.on(RoomEvent.Disconnected, () => {
      if (roomRef.current === room) stop();
    });
    room.registerTextStreamHandler(TRANSCRIPTION_TOPIC, async (reader, { identity }) => {
      const set = identity === room.localParticipant.identity ? setTranscript : setReply;
      let text = "";
      for await (const chunk of reader) {
        text += chunk;
        set(text);
      }
    });

    try {
      const res = await fetch(`${API_URL}${TOKEN_PATH}?user_id=${userId()}`);
      if (!res.ok) throw new Error(`token request failed (${res.status})`);
      const { url, token } = await res.json();
      await room.connect(url, token);
      await room.startAudio();
      await room.localParticipant.setMicrophoneEnabled(true);
      if (roomRef.current === room) setStatus("on");
    } catch (err) {
      console.error("voice connection failed", err);
      if (roomRef.current === room) {
        stop();
        setError(err.message);
      }
    }
  }, [stop]);

  useEffect(() => stop, [stop]);
  const getSpeechLevel = useCallback(() => analyserRef.current?.calculateVolume() ?? 0, []);

  return { status, agentState, transcript, reply, error, start, stop, getSpeechLevel };
}
