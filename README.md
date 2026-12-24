# lucy-fe

Lucy's robot face in the browser. You talk, the browser turns speech into text, `lucy-core` answers,
and the browser speaks the reply while the face shows its emotion.

```
mic → speech recognition → POST /v2/chat → speech synthesis → speaker
```

## Run

```bash
# backend (separate terminal)
cd ../core && uv run --env-file .env python src/main.py

npm install
npm run dev        # http://localhost:5173
```

Set `VITE_LUCY_API_URL` in `.env` to use another backend.

## Limits

- Needs the Web Speech API: Chrome and Safari work, Firefox has no speech recognition.
- Chrome sends the audio to Google to recognise it.
- You take turns with Lucy; you can't interrupt by talking over her.
