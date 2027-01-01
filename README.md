# lucy-fe

Lucy in the browser, as an animated character on a video-call screen. You talk, the browser turns speech into text, `lucy-core` answers,
and sends the reply back sentence by sentence, each with its speech, while her face shows the emotion.

```
mic → speech recognition → WebSocket /v1/stream/fe → audio → speaker
```

If a sentence has no audio (the voice model is missing on the server, or it failed or was too slow), the browser's own voice says it.

## Run

```bash
# backend (separate terminal)
cd ../core && uv run --env-file .env python -m lucy.main

npm install
npm run dev        # http://localhost:5173
```

Set `VITE_LUCY_API_URL` in `.env` to use another backend.

The message protocol is in `lucy-core`, `docs/EL-27-streaming-spec.md`. The server only accepts
the stream from web addresses listed by name in its `server.allowed_origins`; `*` does not count.

## Layout

```
src/
  main.jsx            starts the app
  app/                App.jsx picks the screen; base.css has the shared styles
  characters/         who you can talk to, as data only
    index.js          the list, and the default
    lucy/             name, voice, outfits, pictures and rig.js (where her features are)
  features/
    auth/             sign in and out: AuthProvider (useAuth), LoginPage, session
    call/             the call screen
    voice/            speech recognition, the stream, playing the reply
    avatar/           draws and animates any character
    lab/              sliders for tuning expressions, development only
```

Each feature keeps its own styles and constants. Features get the character as a prop and do not import one by name.

## Login

A placeholder: any email and password open the call screen, nothing is sent or stored, and it protects nothing.
Real authentication goes in `src/features/auth/AuthProvider.jsx`.

## Characters and outfits

There is one character, Lucy, with two looks: `fresh` (the default) and `classic`. There is no screen for choosing yet;
change `defaultOutfit` in `src/characters/lucy/index.js`.

- **Outfit:** add the picture to the character's folder and an entry to `outfits` in its `index.js`, with the `backdrop`
  that continues the wall behind her. If the size, pose and face position are the same as in another picture, use that
  picture's rig; otherwise measure a new one.
- **Character:** copy `src/characters/lucy/`, change the name, voice and pictures, measure the features of the new
  picture in `rig.js`, and add it to `src/characters/index.js`. Add her `id` and Kokoro voice to `voice.characters`
  in the config of `lucy-core`.

## The face

The picture is animated by a WebGL shader (`src/features/avatar/shader.js`). Every expression is a set of
numbers for the head, body, each eye, each eyebrow and the lips, listed in `src/features/avatar/poses.js` and shared
by all characters. If the server adds a `face` object with any of them to `reply.start`, it is laid over the preset of
the emotion.

To tune expressions, run `npm run dev` and open `http://localhost:5173/?lab`: a slider for every number, starting
from any preset. **Copy JSON** gives the pose to paste into `poses.js`. The lab is not part of the built site.

## Limits

- Needs the Web Speech API: Chrome and Safari work, Firefox has no speech recognition.
- Chrome sends the audio to Google to recognise it.
- You take turns with Lucy; you can't interrupt by talking over her.
