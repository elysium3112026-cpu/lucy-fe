# lucy-fe

Lucy in the browser, as an animated character on a video-call screen. You talk, the browser turns speech into text, `lucy-core` answers,
and the browser speaks the reply sentence by sentence while her face shows the emotion.

```
mic → speech recognition → WebSocket /v1/stream → speech synthesis → speaker
```

## Run

```bash
# backend (separate terminal)
cd ../core && uv run --env-file .env python src/main.py

npm install
npm run dev        # http://localhost:5173
```

Set `VITE_LUCY_API_URL` in `.env` to use another backend.

The message protocol is in `lucy-core`, `docs/EL-27-streaming-spec.md`. The server only accepts
the stream from web addresses listed by name in its `server.allowed_origins`; `*` does not count.

## Login

A placeholder: any email and password open the call screen, nothing is sent or stored, and it protects nothing.

## Lucy's face

`src/assets/lucy.jpg` is animated by a WebGL shader (`src/avatar/shader.js`). Every expression is a set of
numbers for the head, body, each eye, each eyebrow and the lips, listed in `src/avatar/poses.js`. If the server
adds a `face` object with any of them to `reply.start`, it is laid over the preset of the emotion. The feature positions in the shader belong to this picture; another one needs new numbers.

To tune expressions, run `npm run dev` and open `http://localhost:5173/?lab`: a slider for every number, starting
from any preset. **Copy JSON** gives the pose to paste into `poses.js`. The lab is not part of the built site.

## Limits

- Needs the Web Speech API: Chrome and Safari work, Firefox has no speech recognition.
- Chrome sends the audio to Google to recognise it.
- You take turns with Lucy; you can't interrupt by talking over her.
