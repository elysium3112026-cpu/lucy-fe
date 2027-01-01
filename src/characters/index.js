import { lucy } from "./lucy/index.js";

// Everyone you can talk to, by id.
export const CHARACTERS = { [lucy.id]: lucy };
export const DEFAULT_CHARACTER = lucy;

// The wall behind her, in the look she wears by default.
export const backdropOf = (character) => character.outfits[character.defaultOutfit].backdrop;
