// Unicode Tamil → the Mallikai font's key code (a Bamini-style legacy layout), in TypeScript so
// pages can show any Tamil text in Mallikai without converting it by hand.
// A port of scripts/to-mallikai.py: keep the two key maps in step.

const VOWELS: Record<string, string> = {
  அ: "m", ஆ: "M", இ: ",", ஈ: "<", உ: "c", ஊ: "C",
  எ: "v", ஏ: "V", ஐ: "I", ஒ: "x", ஓ: "X", ஔ: "xs", ஃ: "/",
};
const CONSONANTS: Record<string, string> = {
  க: "f", ங: "q", ச: "r", ஞ: "Q", ட: "l", ண: "z", த: "j", ந: "e",
  ப: "g", ம: "k", ய: "a", ர: "u", ல: "y", வ: "t", ழ: "o", ள: "s",
  ற: "w", ன: "d", ஜ: "[", ஷ: "\\", ஸ: "]", ஹ: "`",
};
// Consonant + ு are single glyphs (uppercase keys in this font).
const U_SIGN: Record<string, string> = {
  க: "F", ச: "R", ட: "L", ண: "Z", த: "J", ந: "E", ப: "G", ம: "K",
  ய: "A", ர: "U", ல: "Y", வ: "T", ழ: "O", ள: "S", ற: "W", ன: "D",
};
// Consonant + ூ: own glyph, or the ு glyph plus the "+" tail.
const UU_SIGN: Record<string, string> = {
  க: "$", ச: "#", ட: "^", ப: "\xa9", ம: "%", ய: "\xc2", ர: "&", ழ: "*",
  ண: "Z+", த: "J+", ந: "E+", ல: "Y+", வ: "T+", ள: "S+", ற: "W+", ன: "D+",
};
// Grantha letters (and ங ஞ) take separate ு / ூ signs after the consonant.
for (const c of "ஙஞஜஷஸஹ") {
  U_SIGN[c] = CONSONANTS[c] + "{";
  UU_SIGN[c] = CONSONANTS[c] + "_";
}
const LIGATURE_SIGN: Record<string, string> = { "டி": "b", "டீ": "B" };
const SRI = "ஸ்ரீ"; // one glyph: "="
const KSSA = "க்ஷ"; // one glyph "~", takes vowel signs like a consonant
const AFTER: Record<string, string> = { "ா": "h", "ி": "p", "ீ": "P", "்": ";" };
const BEFORE: Record<string, string> = { "ெ": "n", "ே": "N", "ை": "i" };
const SPLIT: Record<string, [string, string]> = { "ொ": ["n", "h"], "ோ": ["N", "h"], "ௌ": ["n", "s"] };

/**
 * Characters that may sit inside a Mallikai run. Every other ASCII key in this font draws a
 * Tamil letter, so Latin, digits, ₹, ';', '"', '/' and the rest stay in the regular font.
 * ',' is allowed: it is drawn with its own key, '>'.
 */
const NEUTRAL = new Set(" \n.!?-–—:()',");

const isTamil = (ch: string) => ch >= "஀" && ch <= "௿";

/** Converts one Tamil run. Throws on a letter with no Mallikai glyph. */
export function toMallikai(text: string): string {
  const out: string[] = [];
  let i = 0;
  while (i < text.length) {
    if (text.startsWith(SRI, i)) {
      out.push("=");
      i += SRI.length;
      continue;
    }
    let ch = text[i];
    if (text.startsWith(KSSA, i)) {
      ch = KSSA;
      i += KSSA.length - 1;
    }
    const next = text[i + 1] ?? "";
    if (ch === KSSA || ch in CONSONANTS) {
      const base = ch === KSSA ? "~" : CONSONANTS[ch];
      if (ch + next in LIGATURE_SIGN) {
        out.push(LIGATURE_SIGN[ch + next]);
        i += 2;
      } else if (next === "ு") {
        if (!(ch in U_SIGN)) throw new Error(`no Mallikai glyph for ${ch}ு`);
        out.push(U_SIGN[ch]);
        i += 2;
      } else if (next === "ூ") {
        if (!(ch in UU_SIGN)) throw new Error(`no Mallikai glyph for ${ch}ூ`);
        out.push(UU_SIGN[ch]);
        i += 2;
      } else if (next in AFTER) {
        out.push(base + AFTER[next]);
        i += 2;
      } else if (next in BEFORE) {
        out.push(BEFORE[next] + base);
        i += 2;
      } else if (next in SPLIT) {
        const [pre, post] = SPLIT[next];
        out.push(pre + base + post);
        i += 2;
      } else {
        out.push(base);
        i += 1;
      }
      continue;
    }
    if (ch in VOWELS) out.push(VOWELS[ch]);
    else if (ch === ",") out.push(">");
    else if (NEUTRAL.has(ch)) out.push(ch);
    else throw new Error(`cannot convert ${JSON.stringify(ch)}`);
    i += 1;
  }
  return out.join("");
}

export type TamilRun = { mallikai: true; text: string } | { mallikai: false; text: string };

/**
 * Splits mixed text into runs to draw in Mallikai (Tamil, converted) and runs to keep in the
 * regular font (Latin, digits, symbols). Spaces and safe punctuation join the run around them.
 * A Tamil run Mallikai can't draw is kept as Unicode Tamil (regular Tamil font) instead.
 */
export function splitForMallikai(text: string): TamilRun[] {
  type Raw = { tamil: boolean; text: string };
  const raw: Raw[] = [];
  let pending = ""; // neutral characters before the first strong one
  for (const ch of text) {
    const kind = isTamil(ch) ? "t" : NEUTRAL.has(ch) ? "n" : "l";
    const last = raw[raw.length - 1];
    if (kind === "n") {
      if (last) last.text += ch;
      else pending += ch;
      continue;
    }
    const tamil = kind === "t";
    if (last && last.tamil === tamil) last.text += ch;
    else raw.push({ tamil, text: pending + ch });
    pending = "";
  }
  if (pending) raw.push({ tamil: false, text: pending });

  return raw.map(({ tamil, text }) => {
    if (!tamil) return { mallikai: false, text };
    try {
      return { mallikai: true, text: toMallikai(text) };
    } catch {
      return { mallikai: false, text };
    }
  });
}
