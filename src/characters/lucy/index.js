import portrait from "./portrait.jpg";
import { rig } from "./rig.js";

export const lucy = {
  id: "lucy",
  name: "Lucy",
  // Used only when the server sends no audio: the first of these that the browser has, else its default.
  // Her real voice is set in lucy-core, config/config.yaml, under her id.
  voice: {
    names: ["Samantha", "Microsoft Aria", "Microsoft Jenny", "Microsoft Zira", "Google US English"],
    pitch: 1.1,
  },
  rig,
  outfits: { classic: portrait },
  defaultOutfit: "classic",
};
