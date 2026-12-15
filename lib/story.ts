import { SITE_URL } from "@/lib/site";

/** The website's address as printed on every story: "ezhupira.in". */
export const SITE_DOMAIN = new URL(SITE_URL).host;

/** The reader's page: what the stamp's QR code opens, and the link readers add to their story. */
export const stampUrl = (token: string) => `${SITE_URL}/s/${token}`;

/** A reader's story image. Raise `v` when its design changes, so browsers drop the old picture. */
export const storyPath = (token: string) => `/s/${token}/story.png?v=4`;
