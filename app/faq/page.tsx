import type { Metadata } from "next";
import Link from "next/link";
import { LifeBuoy, PackageSearch } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { Localized } from "@/components/localized-text";
import { PageNoise, TOP_NOISE_OFFSET } from "@/components/page-noise";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TamilText } from "@/components/tamil-text";
import { buttonVariants } from "@/components/ui/button";
import { nextUpcoming } from "@/lib/books";
import { getBooks } from "@/lib/catalog";
import { FAQ_PAGE_TA, faqSectionsTa } from "@/lib/faq-ta";
import { releaseLabel } from "@/lib/release";
import { breadcrumbLd, faqLd, faqSections, type FaqSection } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "FAQ: orders, payments & refunds",
  description:
    "Answers about Ezhupira and the books of Prasanth J, how payment works, cancellations and refunds, shipping and order tracking.",
  alternates: { canonical: "/faq" },
};

/** Section links and the questions, in one language. Tamil is drawn in Mallikai. */
function FaqBody({ sections, tamil }: { sections: FaqSection[]; tamil: boolean }) {
  const text = (s: string) => (tamil ? <TamilText text={s} /> : s);
  return (
    <>
      <nav aria-label="FAQ sections" className="flex flex-wrap gap-2">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {text(s.title)}
          </a>
        ))}
      </nav>

      {sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-24 space-y-4">
          <h2 id={`${section.id}-heading`} className="text-lg font-semibold">
            {text(section.title)}
          </h2>
          <div className="divide-y border bg-background">
            {section.items.map(({ q, a }) => (
              <details key={q} className="group px-4 py-3">
                <summary className="cursor-pointer list-none font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                  <span className="mr-2 inline-block text-primary transition-transform group-open:rotate-45">+</span>
                  {text(q)}
                </summary>
                <p className="pt-2 pl-6 text-sm leading-relaxed text-muted-foreground">{text(a)}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export default async function FaqPage() {
  const books = await getBooks();
  const upcoming = nextUpcoming(books);
  const sections = faqSections(books, releaseLabel(upcoming?.releaseAt));
  const sectionsTa = faqSectionsTa(books, upcoming?.releaseAt);

  return (
    <>
      {/* Structured data stays in English for search and answer engines. */}
      <JsonLd
        data={[
          faqLd(sections.flatMap((s) => s.items)),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />
      <SiteHeader />
      <div className="relative isolate flex flex-1 flex-col">
        <PageNoise variant="top" />
        <main className={`mx-auto w-full max-w-3xl flex-1 space-y-10 px-4 pb-16 ${TOP_NOISE_OFFSET}`}>
          <header className="space-y-3 border bg-background p-4">
            <h1 className="text-3xl font-bold tracking-tight">
              <Localized ta={<TamilText text={FAQ_PAGE_TA.title} className="font-normal" />} en="Frequently asked questions" />
            </h1>
            <p className="text-muted-foreground">
              <Localized
                ta={<TamilText text={FAQ_PAGE_TA.intro} />}
                en="About Ezhupira, paying for an order, cancellations and refunds, and delivery."
              />
            </p>
          </header>

          {/* The whole FAQ in the language picked in the header. */}
          <div className="space-y-10">
            <Localized ta={<FaqBody sections={sectionsTa} tamil />} en={<FaqBody sections={sections} tamil={false} />} />
          </div>

          <section className="flex flex-col items-start gap-3 border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium">
              <Localized ta={<TamilText text={FAQ_PAGE_TA.help} />} en="Still need help?" />
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/track-order" className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}>
                <PackageSearch aria-hidden />
                Track order
              </Link>
              <Link href="/support" className={cn(buttonVariants(), "gap-1.5")}>
                <LifeBuoy aria-hidden />
                Contact support
              </Link>
            </div>
          </section>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
