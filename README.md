# lucy-fe

Robot-face frontend. Keeps the mic open and streams speech to the Lucy STT backend; the face reacts.

## Run
```
# backend (separate terminal)
cd ../core && uv run python -m main     # ws://127.0.0.1:8000/ws/stt

npm install
npm run dev        # http://localhost:5173, click "Start listening"
```
Override the URL with `VITE_LUCY_WS_URL` in `.env`.

## Protocol (lucy-core `/ws/stt`)
- client -> server: binary frames of raw 16 kHz mono int16 LE PCM (~100 ms each), then text `{"type":"end"}`
- server -> client:
  - `{type:"partial",text}` about every 1.5 s of audio
  - `{type:"final",text,response?,audio_sample_rate?}`; empty `text` means nothing was heard
  - if `audio_sample_rate` is present, ONE binary frame follows: the spoken reply as mono int16 PCM at that rate (complete clip, not streamed)
  - `{type:"error",message}`; the socket stays open
- No VAD in the backend: `src/useBackend.js` gates the mic (energy threshold, 300 ms preroll), sends only speech, and sends `end` after 800 ms of silence or 25 s (backend caps at 30 s).
- No emotion/intent from the backend yet: the face is driven by client state (listening, hearing, thinking, speaking). The parser already accepts optional `emotion`/`intent` on `final` for later.
- The mic is ignored while the reply plays so the robot doesn't hear itself.
- All TTS delivery knowledge is in `src/tts/adapter.js`; "Mock speech" plays a synthetic clip to test the mouth offline.
- "Send audio file" decodes a file, resamples to 16 kHz mono and streams it as one utterance.
- Localhost only: no auth or origin check. The Anthropic key stays server-side.

## Backend
`cd ../core && uv sync && uv run python src/main.py` (needs `ANTHROPIC_API_KEY` and `models/tts/en_US-lessac-medium.onnx`).
