"""Convert Unicode Tamil to the Mallikai font's key code (a Bamini-style legacy layout).

Mallikai has no Unicode Tamil glyphs; it draws Tamil on ASCII keys. Text shown in that
font has to be typed in its key code, so convert it here, then check the preview image.

Usage:
    python scripts/to-mallikai.py "நான் யார்?" [preview.png]
    python scripts/to-mallikai.py --to-tamil 'ehd; ahu;?'     (back to Unicode Tamil)
    python scripts/to-mallikai.py --to-tamil --file code.txt

The key map was read off the font itself (public/fonts/mallikai-regular.ttf). Letters
not in the map raise an error instead of guessing.
"""
import sys

sys.stdout.reconfigure(encoding="utf-8")

VOWELS = {
    "அ": "m", "ஆ": "M", "இ": ",", "ஈ": "<", "உ": "c", "ஊ": "C",
    "எ": "v", "ஏ": "V", "ஐ": "I", "ஒ": "x", "ஓ": "X", "ஔ": "xs", "ஃ": "/",
}
CONSONANTS = {
    "க": "f", "ங": "q", "ச": "r", "ஞ": "Q", "ட": "l", "ண": "z", "த": "j", "ந": "e",
    "ப": "g", "ம": "k", "ய": "a", "ர": "u", "ல": "y", "வ": "t", "ழ": "o", "ள": "s",
    "ற": "w", "ன": "d", "ஜ": "[", "ஷ": "\\", "ஸ": "]", "ஹ": "`",
}
# Consonant + ு are single glyphs (uppercase keys in this font).
U_SIGN = {
    "க": "F", "ச": "R", "ட": "L", "ண": "Z", "த": "J", "ந": "E", "ப": "G", "ம": "K",
    "ய": "A", "ர": "U", "ல": "Y", "வ": "T", "ழ": "O", "ள": "S", "ற": "W", "ன": "D",
}
# Consonant + ூ: own glyph, or the ு glyph plus the "+" tail. All checked in the font.
UU_SIGN = {
    "க": "$", "ச": "#", "ட": "^", "ப": "\xa9", "ம": "%", "ய": "\xc2", "ர": "&", "ழ": "*",
    "ண": "Z+", "த": "J+", "ந": "E+", "ல": "Y+", "வ": "T+", "ள": "S+", "ற": "W+", "ன": "D+",
}
# Grantha letters (and ங ஞ) take separate ு / ூ signs after the consonant.
for _c in "ஙஞஜஷஸஹ":
    U_SIGN[_c] = CONSONANTS[_c] + "{"
    UU_SIGN[_c] = CONSONANTS[_c] + "_"
# டி and டீ are single glyphs, not ட + the sign.
LIGATURE_SIGN = {("ட", "ி"): "b", ("ட", "ீ"): "B"}
SRI = "ஸ்ரீ"         # one glyph: "="
KSSA = "க்ஷ"         # one glyph "~", takes vowel signs like a consonant
AFTER = {"ா": "h", "ி": "p", "ீ": "P", "்": ";"}       # signs drawn after the consonant
BEFORE = {"ெ": "n", "ே": "N", "ை": "i"}                # signs drawn before it
SPLIT = {"ொ": ("n", "h"), "ோ": ("N", "h"), "ௌ": ("n", "s")}  # before + after
# Punctuation that sits on Tamil keys in this font: "," draws இ and ";" draws the pulli.
PUNCT = {",": ">"}
PASS = set(" \n.!?-–—:()0123456789₹/")


def to_mallikai(text: str) -> str:
    out = []
    i = 0
    while i < len(text):
        if text.startswith(SRI, i):
            out.append("="); i += len(SRI); continue
        ch = text[i]
        if text.startswith(KSSA, i):
            ch, i = KSSA, i + len(KSSA) - 1  # treat as one consonant
        nxt = text[i + 1] if i + 1 < len(text) else ""
        if ch == KSSA or ch in CONSONANTS:
            base = "~" if ch == KSSA else CONSONANTS[ch]
            if (ch, nxt) in LIGATURE_SIGN:
                out.append(LIGATURE_SIGN[(ch, nxt)]); i += 2; continue
            if nxt == "ு":
                if ch not in U_SIGN:
                    raise ValueError(f"no Mallikai glyph for {ch}ு")
                out.append(U_SIGN[ch]); i += 2; continue
            if nxt == "ூ":
                if ch not in UU_SIGN:
                    raise ValueError(f"no Mallikai glyph for {ch}ூ")
                out.append(UU_SIGN[ch]); i += 2; continue
            if nxt in AFTER:
                out.append(base + AFTER[nxt]); i += 2; continue
            if nxt in BEFORE:
                out.append(BEFORE[nxt] + base); i += 2; continue
            if nxt in SPLIT:
                pre, post = SPLIT[nxt]
                out.append(pre + base + post); i += 2; continue
            out.append(base); i += 1; continue
        if ch in VOWELS:
            out.append(VOWELS[ch]); i += 1; continue
        if ch == "'":
            out.append("'"); i += 1; continue
        if ch in PUNCT:
            out.append(PUNCT[ch]); i += 1; continue
        if ch == ";":
            raise ValueError("';' has no Mallikai key (it draws the pulli)")
        if ch in PASS or ch.isascii():
            out.append(ch); i += 1; continue
        raise ValueError(f"cannot convert {ch!r} (U+{ord(ch):04X})")
    return "".join(out)


# Reverse maps (Mallikai key code -> Unicode), built from the ones above.
_CONS = {v: k for k, v in CONSONANTS.items()} | {"~": KSSA}     # take a vowel sign
_SYLL = (                                                        # complete as they are
    {v: k for k, v in VOWELS.items()}
    | {v: c + "ு" for c, v in U_SIGN.items()}
    | {v: c + "ூ" for c, v in UU_SIGN.items()}
    | {v: c + s for (c, s), v in LIGATURE_SIGN.items()}
    | {"=": SRI}
    | {v: k for k, v in PUNCT.items()}
)
_AFTER = {v: k for k, v in AFTER.items()}
_BEFORE = {v: k for k, v in BEFORE.items()}


def from_mallikai(code: str) -> str:
    """Mallikai key code -> Unicode Tamil (the reverse of to_mallikai)."""
    out = []
    i = 0

    def at(j: int) -> str:
        return code[j] if j < len(code) else ""

    def syllable(j: int):
        """Read one letter at j: (unicode, is_consonant, next index) or None."""
        two = code[j:j + 2]
        # "xs" is ஔ, unless the s is ள carrying its own sign (ஒள்ளி = x s ; s p).
        if len(two) == 2 and two in _SYLL and not (two == "xs" and at(j + 2) in _AFTER):
            return _SYLL[two], False, j + 2
        ch = at(j)
        if ch in _CONS:
            return _CONS[ch], True, j + 1
        if ch in _SYLL:
            return _SYLL[ch], False, j + 1
        return None

    while i < len(code):
        ch = code[i]
        if ch in _BEFORE:
            # ெ ே ை are typed before their consonant; ொ ோ ௌ wrap it (n f h = கொ).
            read = syllable(i + 1)
            if not read or not read[1]:
                raise ValueError(f"{ch!r} must come before a consonant")
            cons, _, j = read
            if ch in "nN" and at(j) == "h":
                out.append(cons + ("ொ" if ch == "n" else "ோ")); i = j + 1; continue
            if ch == "n" and at(j) == "s" and at(j + 1) not in _AFTER:
                out.append(cons + "ௌ"); i = j + 1; continue
            out.append(cons + _BEFORE[ch]); i = j; continue
        read = syllable(i)
        if read:
            text, is_cons, i = read
            if is_cons and at(i) in _AFTER:
                text += _AFTER[at(i)]; i += 1
            elif text.endswith("ு") and at(i) == "h":
                # The ு glyph plus the ா stroke ("Dh") draws an old-style ூ; people type it
                # that way instead of "D+", so read it as ூ.
                text = text[:-1] + "ூ"; i += 1
            out.append(text); continue
        if ch in PASS or ch == "'" or (ch.isascii() and not ch.isalpha()):
            out.append(ch); i += 1; continue
        near = code[max(0, i - 8):i + 8]
        raise ValueError(f"cannot read {ch!r} as Mallikai (at character {i + 1}, near {near!r})")
    return "".join(out)


if __name__ == "__main__":
    if sys.argv[1] == "--to-tamil":
        # Text in the argument, or a file with --file (no shell quoting trouble: in PowerShell
        # a ` inside "double quotes" is an escape and gets dropped; use 'single quotes').
        if sys.argv[2] == "--file":
            code = open(sys.argv[3], encoding="utf-8").read().rstrip("\n")
        else:
            code = sys.argv[2]
        print(from_mallikai(code))
        sys.exit()
    src = sys.argv[1]
    key = to_mallikai(src)
    print(key)
    if len(sys.argv) > 2:
        from PIL import Image, ImageDraw, ImageFont

        font = ImageFont.truetype("public/fonts/mallikai-regular.ttf", 44)
        ref = ImageFont.truetype("C:/Windows/Fonts/Nirmala.ttc", 36)
        w = 60 + int(font.getlength(key))
        img = Image.new("RGB", (max(w, 1200), 140), "white")
        d = ImageDraw.Draw(img)
        d.text((10, 10), src, font=ref, fill="gray")
        d.text((10, 70), key, font=font, fill="black")
        img.save(sys.argv[2])
