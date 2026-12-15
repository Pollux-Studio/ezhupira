// Pre-order stamps. Every pre-order has its own: the painting as a perforated stamp, with a QR code
// in it that opens the reader's page (/s/<token>). Drawn here, not by hand, because each one
// carries a different link. Used by app/s/[token]/stamp.png and story.png.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Avatar, Style } from "@dicebear/core";
import glyphs from "@dicebear/styles/glyphs.json";
import qrcode from "qrcode-generator";
import luma from "@/assets/stamp/art-luma.json";
import { API_URL } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

/** A version 3 QR code. The artwork is prepared for this size (scripts/render-stamp-art.py). */
const MODULES = 29;

/** The page the stamp's QR code opens. */
export const stampUrl = (token: string) => `${SITE_URL}/s/${token}`;

export type Stamp = { name: string; avatarSeed?: string; bookSlug: string };

const avatarStyle = new Style(glyphs);

/** The reader's avatar, the same one the site shows (components/user-avatar.tsx). Base64: Satori can't read DiceBear's own data URI. */
export const avatarUri = (seed: string, size: number) =>
  `data:image/svg+xml;base64,${Buffer.from(new Avatar(avatarStyle, { seed, size, borderRadius: 50 }).toString()).toString("base64")}`;

/** Who a stamp belongs to (name and avatar) and for which book, or null if there's no such stamp. */
export async function getStamp(token: string): Promise<Stamp | null> {
  if (!/^[\w-]{8}$/.test(token)) return null;
  const res = await fetch(`${API_URL}/stamps/${token}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Stamp lookup failed: HTTP ${res.status}`);
  return ((await res.json()) as { stamp: Stamp }).stamp;
}

const asset = async (file: string, mime: string) =>
  `data:${mime};base64,${(await readFile(path.join(process.cwd(), "assets", "stamp", file))).toString("base64")}`;

export const stampArt = () => asset("art.jpg", "image/jpeg");
export const storyBackground = () => asset("story-bg.jpg", "image/jpeg");
/** Title logos by book, 900 × 303 (a PNG of public/parai-logo.svg: Satori can't draw the SVG file). */
const LOGOS: Record<string, string> = { "parai-isai-kalaignan": "logo.png" };
export const bookLogo = async (slug: string) => (LOGOS[slug] ? asset(LOGOS[slug], "image/png") : null);

const square = (x: number, y: number, size: number) => `M${x} ${y}h${size}v${size}h${-size}z`;
const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= MODULES - 8 && y < 8) || (x < 8 && y >= MODULES - 8);

/** The QR code's shapes over the art, in units of one QR square. */
function qrPaths(url: string) {
  const qr = qrcode(3, "Q"); // Q: still reads with a quarter of it damaged or covered
  qr.addData(url, "Byte");
  qr.make();

  let dark = "";
  let light = "";
  const DOT = 0.42;
  const inset = (1 - DOT) / 2;
  for (let y = 0; y < MODULES; y++) {
    for (let x = 0; x < MODULES; x++) {
      const on = qr.isDark(y, x);
      // The parts scanners lock on to are drawn solid: corner squares, checkerboard lines and the
      // small square at the bottom right. The rest are dots, so the painting shows through.
      const solid = inFinder(x, y) || x === 6 || y === 6 || (x >= 20 && x <= 24 && y >= 20 && y <= 24);
      if (solid) {
        if (on) dark += square(x, y, 1);
        else light += square(x, y, 1);
      } else if (on) dark += square(x + inset, y + inset, DOT);
      else if (luma[y][x] < 200) light += square(x + inset, y + inset, DOT);
    }
  }
  return { dark, light };
}

/** The stamp's paper: a square with half-circle bites along every edge. */
function perforated(size: number) {
  const bites = 17;
  const step = size / bites;
  const r = step * 0.3;
  const gap = (step - 2 * r) / 2;
  const edge = (dx: number, dy: number) =>
    Array.from({ length: bites }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}l${dx * gap} ${dy * gap}`).join("");
  return `M0 0${edge(1, 0)}${edge(0, 1)}${edge(-1, 0)}${edge(0, -1)}z`;
}

/** The stamp, `size` pixels square, for ImageResponse. */
export function StampArt({ url, art, size, shadow = false }: { url: string; art: string; size: number; shadow?: boolean }) {
  const { dark, light } = qrPaths(url);
  const inner = Math.round(size * 0.784);
  const margin = (size - inner) / 2;
  const layer = { position: "absolute" as const, left: margin, top: margin };
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size }}>
      {/* A soft shadow from a few faint copies: Satori's own shadow filter also darkens the art. */}
      {shadow &&
        [4, 9, 15].map((y) => (
          <svg key={y} width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", left: 0, top: y }}>
            <path d={perforated(size)} fill="rgba(58,21,18,0.09)" />
          </svg>
        ))}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={perforated(size)} fill="#fff" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by Satori, not a web page */}
      <img src={art} alt="" width={inner} height={inner} style={layer} />
      <svg width={inner} height={inner} viewBox={`0 0 ${MODULES} ${MODULES}`} style={layer}>
        <path d={light} fill="#fff" />
        <path d={dark} fill="#000" />
      </svg>
    </div>
  );
}

/** A token always draws the same picture, so browsers and the CDN may keep it. */
export const STAMP_CACHE = { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400" };
