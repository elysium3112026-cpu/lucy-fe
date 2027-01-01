import portrait from "./portrait.jpg";
import portraitFresh from "./portrait-fresh.jpg";
import { rig } from "./rig.js";
import { rigFresh } from "./rig-fresh.js";

export const lucy = {
  id: "lucy",
  name: "Lucy",
  // Used only when the server sends no audio: the first of these that the browser has, else its default.
  // Her real voice is set in lucy-core, config/config.yaml, under her id.
  voice: {
    names: ["Samantha", "Microsoft Aria", "Microsoft Jenny", "Microsoft Zira", "Google US English"],
    pitch: 1.1,
  },
  // Each look: its picture, where her features are in it, and the wall that continues behind it.
  outfits: {
    classic: { portrait, rig, backdrop: "linear-gradient(90deg, #c98a34, #dc9f42 28%, #ecd25a 72%, #dba945)" },
    fresh: { portrait: portraitFresh, rig: rigFresh, backdrop: "linear-gradient(90deg, #969695 20%, #8b8c8c 80%)" },
  },
  defaultOutfit: "fresh",
};
