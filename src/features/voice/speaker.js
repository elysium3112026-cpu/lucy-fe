import { SILENCE, SPEECH_LANGUAGE } from "./constants.js";
import { readMouth } from "./lipSync.js";

// The first of the wanted voices that the browser has, if any.
function findVoice(names) {
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  return names.map((name) => voices.find((v) => v.name.startsWith(name))).find(Boolean);
}

// Speaks one sentence at a time: the server's audio, or the browser's own voice when there is none.
// `browserVoice` is the character's: { names, pitch }.
export function createSpeaker(browserVoice) {
  const player = new Audio();
  let utterance = null; // kept here, or the browser may drop it before it ends
  let stopped = false;
  let mouthAt = null; // of the audio that is playing

  const sayInBrowser = (text, onEnd) => {
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANGUAGE;
    const voice = findVoice(browserVoice.names);
    if (voice) utterance.voice = voice;
    utterance.pitch = browserVoice.pitch;
    utterance.onend = () => onEnd(true);
    utterance.onerror = () => onEnd(false);
    window.speechSynthesis.speak(utterance);
  };

  return {
    // Some browsers only allow sound later if the first one comes from a click.
    unlock() {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
      player.src = SILENCE;
      player.play().catch(() => {});
    },
    // `audio` is base64 MP3 or null. Calls onEnd(said) once.
    say(text, audio, onEnd) {
      mouthAt = null;
      if (!audio) return sayInBrowser(text, onEnd);
      readMouth(audio).then(
        (read) => {
          if (player.src.endsWith(audio)) mouthAt = read;
        },
        (problem) => console.warn("could not read the mouth from the audio", problem),
      );
      let failed = false;
      const fail = (problem) => {
        if (failed || stopped) return; // both play() and onerror report a broken file
        failed = true;
        mouthAt = null;
        console.warn("could not play the audio, using the browser voice", problem);
        sayInBrowser(text, onEnd);
      };
      player.onended = () => onEnd(true);
      player.onerror = () => fail(player.error?.message);
      player.src = `data:audio/mpeg;base64,${audio}`;
      player.play().catch(fail);
    },
    // The shape of the mouth right now, or null if it is not known (the browser's own voice).
    mouth: () => mouthAt?.(player.currentTime) ?? null,
    stop() {
      stopped = true;
      player.onended = player.onerror = null;
      player.pause();
      window.speechSynthesis.cancel();
    },
  };
}
