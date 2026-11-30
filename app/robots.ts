import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Everything may be crawled, including by AI answer engines. Private pages (sign-in, profile,
// orders, pre-order checkout) stay out of search with a `noindex` meta tag in their metadata.
// They must NOT be disallowed here: a blocked page's noindex is never read, and Google then
// indexes the bare URL from links to it ("Indexed, though blocked by robots.txt").

// AI crawlers named explicitly so a future blanket rule can't shut them out by accident.
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
  "meta-externalagent",
  "Amazonbot",
  "DuckAssistBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt", "/llms-full.txt"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
