import { ImageResponse } from "next/og";
import { getBook } from "@/lib/catalog";
import { splitForMallikai } from "@/lib/mallikai";
import { Mallikai, ogFonts } from "@/lib/og";
import { avatarUri, bookLogo, getStamp, StampArt, stampArt, stampUrl, storyBackground } from "@/lib/stamp";
import { INSTAGRAM_HANDLE } from "@/lib/story";

const INK = "#3A1512";
const RED = "#D6363A";

/**
 * The Instagram story (1080 × 1920): the reader, the book, their stamp. Instagram covers the top
 * and bottom of a story with its own buttons, so nothing sits in the first 250 or last 300 pixels.
 */
export async function GET(_req: Request, { params }: RouteContext<"/s/[token]/story.png">) {
  const { token } = await params;
  const stamp = await getStamp(token);
  if (!stamp) return new Response("Stamp not found", { status: 404 });
  const [art, background, fonts, logo, book] = await Promise.all([
    stampArt(),
    storyBackground(),
    ogFonts(),
    bookLogo(stamp.bookSlug),
    getBook(stamp.bookSlug),
  ]);
  // Very long names are cut, so they stay on one line.
  const name = [...stamp.name].length > 28 ? `${[...stamp.name].slice(0, 27).join("")}…` : stamp.name;

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: 1080, height: 1920, fontFamily: "Geist", color: INK }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn by Satori, not a web page */}
        <img src={background} alt="" width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 1080, paddingTop: 255 }}>
          {stamp.avatarSeed && (
            // eslint-disable-next-line @next/next/no-img-element -- drawn by Satori, not a web page
            <img src={avatarUri(stamp.avatarSeed, 140)} alt="" width={140} height={140} style={{ borderRadius: 70, border: "6px solid #fff" }} />
          )}
          <div style={{ display: "flex", marginTop: 16, fontSize: 46 }}>
            {splitForMallikai(name).map((run, i) => (
              <span key={i} style={{ whiteSpace: "pre", fontFamily: run.mallikai ? "Mallikai" : "Geist" }}>
                {run.text}
              </span>
            ))}
          </div>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- drawn by Satori, not a web page
            <img src={logo} alt="" width={640} height={215} style={{ marginTop: 34 }} />
          ) : (
            // A book without a logo: its title in the site's Tamil font.
            book?.titleMallikai && (
              <div style={{ display: "flex", marginTop: 48, fontSize: 92, lineHeight: 1.1, color: RED }}>
                <Mallikai>{book.titleMallikai}</Mallikai>
              </div>
            )
          )}
          <div style={{ display: "flex", marginTop: 36, transform: "rotate(-2deg)" }}>
            <StampArt url={stampUrl(token)} art={art} size={580} shadow />
          </div>
          <div style={{ display: "flex", marginTop: 48, fontSize: 52 }}>I pre-ordered my book.</div>
          <div style={{ display: "flex", marginTop: 4, fontSize: 52, color: RED }}>What about you?</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 36 }}>{INSTAGRAM_HANDLE}</div>
        </div>
      </div>
    ),
    // Kept briefly: the reader's name can change.
    { width: 1080, height: 1920, fonts, headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
