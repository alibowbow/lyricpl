// --- Syllable splitting for karaoke fill -----------------------------------
//
// The karaoke highlight advances one SYLLABLE at a time. A syllable unit is:
//   - Korean: a single Hangul block (가-힣). Trailing punctuation ("," "?") and
//     any stray non-Hangul glue onto the preceding block so it never floats.
//   - Anything else (English, numbers, punctuation-only): the whole token stays
//     as one unit. Latin syllabification is unreliable to render, so an English
//     word lights as a unit — its beat is still finely tunable in the editor.
//
// Whitespace is assumed already stripped: pass one whitespace-delimited token.

const HANGUL = /[가-힣]/u;

export function splitSyllables(token = '') {
  const str = String(token);
  if (!HANGUL.test(str)) return str ? [str] : [];
  const units = [];
  for (const ch of Array.from(str)) {
    if (HANGUL.test(ch)) units.push(ch); // each Hangul block starts a syllable
    else if (units.length) units[units.length - 1] += ch; // glue punctuation to prev
    else units.push(ch); // leading non-Hangul (rare) — stands alone until a block
  }
  return units;
}

// How many sheet-music notes a unit is expected to carry. Korean blocks are one
// note each; a whole English token spans its pronounced-syllable count (matching
// how the score splits e.g. "o-ver", "wan-na"). Uses the same syllable counter
// the rest of the app uses so the note-mapping stays consistent.
export function unitNoteCount(unitText, countSyllables) {
  if (HANGUL.test(unitText)) return 1;
  return Math.max(1, countSyllables(unitText));
}

// Flatten a line's word tokens into ordered syllable units, tagging each with
// the word it belongs to (for cue mapping) and whether a space precedes it.
export function lineUnits(words) {
  const units = [];
  words.forEach((w, wordIndex) => {
    const parts = splitSyllables(w.o);
    parts.forEach((text, k) => {
      units.push({
        text,
        wordIndex, // index of the owning word within this list of words
        spaceBefore: wordIndex > 0 && k === 0, // space only before a new word
      });
    });
  });
  return units;
}
