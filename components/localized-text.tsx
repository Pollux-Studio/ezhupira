"use client";

import { useLanguage } from "@/lib/language";

/** Short text in the language picked in the header (Tamil by default). */
export function LocalizedText({ ta, en }: { ta: string; en: string }) {
  const language = useLanguage();
  return language === "en" ? <span lang="en">{en}</span> : <span lang="ta">{ta}</span>;
}

/** Like LocalizedText, for richer content (paragraphs, Mallikai text) in each language. */
export function Localized({ ta, en }: { ta: React.ReactNode; en: React.ReactNode }) {
  const language = useLanguage();
  return <>{language === "en" ? en : ta}</>;
}
