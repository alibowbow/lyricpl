// --- Committed rhythm edits from the in-app editor -------------------------
//
// The rhythm editor lets you hand-tune each syllable's fill duration. Its
// "Export" button prints an updated version of THIS object; paste it here (or
// commit the download) to make your tuning the permanent baseline. Entries here
// override the generated seeds in rhythm.js.
//
//   { [lineIndex]: { lead?: number, syllableBeats: number[] } }
//
// Beats are quarter-note = 1; syllableBeats has one entry per syllable unit of
// the line (Korean = one Hangul block; an English token = one unit).

export const RHYTHM_EDITS = {};
