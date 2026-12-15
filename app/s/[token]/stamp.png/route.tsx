import { ImageResponse } from "next/og";
import { getStamp, STAMP_CACHE, StampArt, stampArt } from "@/lib/stamp";
import { stampUrl } from "@/lib/story";

const SIZE = 1000;

/** The reader's stamp on its own, with a see-through edge: the order page, the email, saving it. */
export async function GET(_req: Request, { params }: RouteContext<"/s/[token]/stamp.png">) {
  const { token } = await params;
  if (!(await getStamp(token))) return new Response("Stamp not found", { status: 404 });
  return new ImageResponse(<StampArt url={stampUrl(token)} art={await stampArt()} size={SIZE} />, {
    width: SIZE,
    height: SIZE,
    headers: STAMP_CACHE,
  });
}
