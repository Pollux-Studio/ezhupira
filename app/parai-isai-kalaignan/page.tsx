import type { Metadata } from "next";
import Image from "next/image";
import { MallikaiText, TamilLabel } from "@/components/book/book-parts";
import { AnnouncementConfetti } from "@/components/announcement-confetti";
import { ScrollPanel } from "@/components/book/scroll-panel";
import { EditionPreorder, type PreorderEdition } from "@/components/edition-preorder";
import { Localized } from "@/components/localized-text";
import { PreorderOrShare } from "@/components/preorder-or-share";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { canOrder, formatPrice, type Book } from "@/lib/books";
import { getBooks } from "@/lib/catalog";
import { releaseLabel } from "@/lib/release";
import { AUTHOR } from "@/lib/site";
import background from "@/public/kalaimagal-bg.jpg";
import art from "@/public/kalaimagal.jpg";
import figure from "@/public/kalaimagal-figure.png";
import logo from "@/public/parai-logo.svg";

/** How each language edition is named and titled in the Pre-order dialog. */
type LanguageEdition = {
  label: { en: string; ta: string; taMallikai: string };
  title: { text: string; mallikai?: string };
};

type Credit = {
  en: string;
  ta: string;
  taMallikai: string;
  /** `en`: the name in English, shown when the site is switched to English. */
  name: { text: string; mallikai?: string; en?: string } | null;
  /** Instagram handle without the @. */
  instagram?: string | null;
};

/** This book in the admin; also this page's address (/parai-isai-kalaignan). */
const SLUG = "parai-isai-kalaignan";

/** Fades only the cut-off base of the lotus at the canvas bottom; the figure stays untouched. */
const FIGURE_MASK = "linear-gradient(to bottom, #000 93%, transparent 100%)";

/**
 * Announcement page for the upcoming book (its book in the admin: SLUG), in a Tamil and an
 * English edition. Editions, prices, Amazon links and when pre-orders open come from the admin;
 * the title, synopsis and credits are set here.
 * Tamil is shown in Mallikai (converted with `python scripts/to-mallikai.py "<text>"`; Mallikai
 * has no ';').
 */
const ANNOUNCEMENT = {
  title: "பறை இசைக் கலைஞன்",
  /** Used in the browser tab and search results only. */
  titleEn: "Parai Isai Kalaignan",
  synopsis: {
    ta: [
      {
        text: "பறையின் ஒலியை எல்லோரும் கேட்கிறார்கள். அதை இசைக்கும் மனிதனை யாரும் பார்ப்பதில்லை.",
        mallikai: "giwapd; xypia vy;NyhUk; Nfl;fpwhu;fs;. mij ,irf;Fk; kdpjid ahUk; ghu;g;gjpy;iy.",
      },
      {
        text: "\"பறை இசைக் கலைஞன்\" பறையின் கதை மட்டுமல்ல; அதைத் தலைமுறைகளாகச் சுமந்த கலைஞர்களின் திறமை, போராட்டம், சமூகத்தில் அவர்களின் இடம் பற்றிய கதை.",
        mallikai:
          "\"giw ,irf; fiyQd;\" giwapd; fij kl;Lky;y mijj; jiyKiwfshfr; Rke;j fiyQu;fspd; jpwik> Nghuhl;lk;> r%fj;jpy; mtu;fspd; ,lk; gw;wpa fij.",
      },
      { text: "பறை வளர்ந்ததா? கலைஞன் வாழ்ந்தானா?", mallikai: "giw tsu;e;jjh? fiyQd; tho;e;jhdh?" },
    ],
    en: [
      "Everyone hears the parai. Few ever look at the man who plays it.",
      "Parai Isai Kalaignan is the story of the drum and the artists who carried it through history, their skill, their struggle and their place in society.",
      "Has the Parai grown, and has the artist truly lived?",
    ],
  },
  /**
   * Credits, in the order shown. A credit with `name: null` is hidden until it's filled in.
   * TODO: cover artist's Instagram handle, designer, editor and publisher.
   */
  credits: [
    { en: "Written by", ta: "எழுத்து", taMallikai: "vOj;J", name: { text: AUTHOR.nameTa, mallikai: "gpurhe;j;.n[", en: AUTHOR.name } },
    { en: "Title design", ta: "தலைப்பு வடிவமைப்பு", taMallikai: "jiyg;G tbtikg;G", name: { text: "விஜயராஜ்", mallikai: "tp[auh[;", en: "Vijayaraj" }, instagram: null },
    { en: "Cover artwork", ta: "அட்டைப்படம்", taMallikai: "ml;ilg;glk;", name: { text: "ஏ. ஜீவனந்தம்", mallikai: "V. [Ptde;jk;", en: "A. Jeevanantham" }, instagram: null },
    { en: "Cover & poster design", ta: "அட்டை & போஸ்டர் வடிவமைப்பு", taMallikai: "ml;il & Ngh];lu; tbtikg;G", name: null },
    { en: "Editing & proofreading", ta: "பதிப்பாய்வு & மெய்ப்பு", taMallikai: "gjpg;gha;T & nka;g;G", name: null },
    { en: "Publisher", ta: "பதிப்பகம்", taMallikai: "gjpg;gfk;", name: null },
  ] as Credit[],
  /**
   * Names and titles for the editions' languages (the `language` set on each edition in the
   * admin). Shown in this order. An edition in another language falls back to its admin name.
   */
  languages: {
    Tamil: {
      label: { en: "Tamil edition", ta: "தமிழ்ப் பதிப்பு", taMallikai: "jkpo;g; gjpg;G" },
      title: { text: "பறை இசைக் கலைஞன்", mallikai: "giw ,irf; fiyQd;" },
    },
    English: {
      label: { en: "English edition", ta: "ஆங்கிலப் பதிப்பு", taMallikai: "Mq;fpyg; gjpg;G" },
      title: { text: "Parai Isai Kalaignan" },
    },
  } as Record<string, LanguageEdition>,
  references: {
    en: ["C. Joe Arun", "Zoe C. Sherinian", "Hugo Gorringe", "Rupa Viswanath", "David Mosse", "Thamarai Selvan Kannan", "Paul D. Greene"],
    ta: "சி. ஜோ அருண், சோயி ஷெரினியன், ஹியூகோ கோரிஞ்ச், ரூபா விஸ்வநாத், டேவிட் மோஸ், தாமரைச்செல்வன் கண்ணன், பால் டி. கிரீன்",
    taMallikai:
      "rp. N[h mUz;> Nrhap n\\updpad;> `pÂNfh NfhupQ;r;> &gh tp];tehj;> Nltpl; Nkh];> jhkiur;nry;td; fz;zd;> ghy; b. fpuPd;",
  },
  thanks: {
    en: "To the parai artists whose music, labour and lives made this book possible.",
    ta: "இந்நூல் உருவாகக் காரணமான பறை இசைக் கலைஞர்களின் இசைக்கும், உழைப்புக்கும், வாழ்க்கைக்கும்.",
    taMallikai: ",e;E+y; cUthff; fhuzkhd giw ,irf; fiyQu;fspd; ,irf;Fk;> ciog;Gf;Fk;> tho;f;iff;Fk;.",
  },
};

export const metadata: Metadata = {
  title: `${ANNOUNCEMENT.title} (${ANNOUNCEMENT.titleEn}): coming soon`,
  description: `${ANNOUNCEMENT.synopsis.en.join(" ")} The upcoming book by Prasanth J.`,
  alternates: { canonical: `/${SLUG}` },
  // Link previews still show the full painting.
  openGraph: { images: [{ url: art.src, width: art.width, height: art.height, alt: ANNOUNCEMENT.title }] },
};

/**
 * The book's editions for the Pre-order dialog. A hardcopy sold here can be picked once
 * pre-orders are open (the form opens with it selected; nothing is paid until launch); one with a store link (the Kindle
 * ebook on Amazon) can be picked as soon as the link is set. Before the book is in the admin, the
 * two hardcopies show as "Pre-orders open soon".
 */
function dialogEditions(book: Book | undefined): PreorderEdition[] {
  const names = ANNOUNCEMENT.languages;
  const order = Object.keys(names);
  const rank = (lang?: string) => (lang && order.includes(lang) ? order.indexOf(lang) : order.length);
  const opensOn = book?.preorderStartsAt ? releaseLabel(book.preorderStartsAt) : undefined;

  if (!book?.editions?.length) {
    return order.map((lang) => ({ id: `hardcopy-${lang.toLowerCase()}`, format: "hardcopy", ...names[lang], opensOn }));
  }
  return [...book.editions]
    .sort((a, b) => rank(a.language) - rank(b.language))
    .map((e) => {
      const named = e.language ? names[e.language] : undefined;
      const open = canOrder(book, e) && !!book.preorderOpen;
      return {
        id: e.id,
        format: e.format ?? (e.id.startsWith("ebook") ? "ebook" : "hardcopy"),
        label: named?.label ?? { en: e.name, ta: e.name, taMallikai: e.name },
        title: named?.title ?? { text: book.title, mallikai: book.titleMallikai },
        price: e.price > 0 ? formatPrice({ amount: e.price, currency: "INR" }) : undefined,
        href: e.url || (open ? `/books/${book.slug}/preorder?edition=${encodeURIComponent(e.id)}` : undefined),
        external: !!e.url,
        payLater: book.status === "upcoming",
        opensOn,
      };
    });
}

export default async function AnnouncementPage() {
  const book = (await getBooks()).find((b) => b.slug === SLUG);
  const [hookTa, bodyTa, questionTa] = ANNOUNCEMENT.synopsis.ta;
  const [hookEn, bodyEn, questionEn] = ANNOUNCEMENT.synopsis.en;

  return (
    // Tablets and up, like the book page: the page is exactly one window tall and never
    // scrolls. The figure on the left is static; only the right column (text and footer)
    // scrolls, in its own area. Phones: a normal scrolling page, figure first.
    <div className="flex flex-1 flex-col md:h-svh md:flex-none md:overflow-clip">
      <SiteHeader />
      {/* A burst of confetti in the painting's colours when the announcement opens. */}
      <AnnouncementConfetti />
      <main className="relative isolate flex flex-1 flex-col overflow-x-clip md:min-h-0">
        {/* Whole-page background: the painting's sky (no figure), covering the page. Positioned on
            the clean upper sky (its lower part has stray brush marks on wide screens). The top
            fades into the page. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 overflow-hidden select-none">
          <Image
            src={background}
            alt=""
            fill
            sizes="100vw"
            placeholder="blur"
            priority
            draggable={false}
            className="object-cover"
            style={{ objectPosition: "50% 35%" }}
          />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10"
          style={{ height: "16rem", background: "linear-gradient(to bottom, var(--background), transparent)" }}
        />
        <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 pt-6 sm:pt-10 md:min-h-0 md:grid-cols-2 md:grid-rows-1 md:gap-12 md:pt-0">
          {/* Left: the cut-out figure and lotus, sharp, over the page background. Static. */}
          <figure
            className="relative mx-auto w-full select-none [-webkit-touch-callout:none] md:self-center"
            // Shaped like the figure file, whatever its export size, and capped so the whole
            // figure always fits the window height on tablets and up.
            style={{
              aspectRatio: `${figure.width} / ${figure.height}`,
              maxWidth: `min(100%, calc((100svh - 6rem) * ${(figure.width / figure.height).toFixed(4)}))`,
            }}
          >
            <Image
              src={figure}
              alt={`${ANNOUNCEMENT.title}: Kalaimagal dancing on a white lotus, playing a drum, by A. Jeevanantham`}
              fill
              sizes="(min-width: 1280px) 640px, (min-width: 768px) 50vw, 100vw"
              // Higher quality than the default 75: the ink lines go soft at 75.
              quality={95}
              priority
              draggable={false}
              className="pointer-events-none object-cover"
              style={{ maskImage: FIGURE_MASK, WebkitMaskImage: FIGURE_MASK }}
            />
            {/* A clear shield over the art: right-click, drag and long-press land on this instead of
                the images, so there's no "Save image" option. It deters casual saving only. */}
            <div aria-hidden className="absolute inset-0" />
          </figure>

          {/* Right: title, synopsis, pre-order and credits, then the footer. The only part that
              scrolls on tablets and up. */}
          <ScrollPanel className="flex flex-col md:py-10">
            <header className="relative z-10 space-y-5 text-center md:my-auto md:text-left">
              {/* The title is the book's logo; the alt text is what screen readers and search see. */}
              <h1>
                <Image src={logo} alt={ANNOUNCEMENT.title} priority draggable={false} className="mx-auto h-auto w-full max-w-sm sm:max-w-lg md:mx-0" />
              </h1>

              {/* Synopsis in the language picked in the header: the hook, the story, the question. */}
              <div className="mx-auto max-w-xl space-y-4 leading-relaxed md:mx-0" style={{ textWrap: "balance" }}>
                <Localized
                  ta={
                    <>
                      <p className="text-2xl"><MallikaiText unicode={hookTa.text} mallikai={hookTa.mallikai} /></p>
                      <p className="text-xl text-muted-foreground"><MallikaiText unicode={bodyTa.text} mallikai={bodyTa.mallikai} /></p>
                      <p className="text-2xl text-primary"><MallikaiText unicode={questionTa.text} mallikai={questionTa.mallikai} /></p>
                    </>
                  }
                  en={
                    <div lang="en" className="space-y-4">
                      <p className="text-lg font-medium">{hookEn}</p>
                      <p className="text-muted-foreground">{bodyEn}</p>
                      <p className="text-lg font-semibold text-primary">{questionEn}</p>
                    </div>
                  }
                />
              </div>

              {/* One pre-order button; its dialog asks which edition (Tamil or English). Readers who
                  have pre-ordered get "Share to your story" in its place. */}
              <PreorderOrShare bookSlug={SLUG}>
                <EditionPreorder editions={dialogEditions(book)} released={book?.status === "published"} />
              </PreorderOrShare>

              <section aria-labelledby="credits-heading" className="space-y-5 pt-4">
                <h2 id="credits-heading" className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
                  <Localized ta={<TamilLabel text="பங்களிப்பு" mallikai="gq;fspg;G" />} en="Credits" />
                </h2>
                <dl className="flex flex-wrap justify-center gap-x-10 gap-y-4 md:justify-start">
                  {ANNOUNCEMENT.credits
                    .filter((c) => c.name)
                    .map((c) => (
                      <div key={c.en} className="space-y-0.5">
                        <dt className="text-xs text-muted-foreground">
                          <Localized ta={<TamilLabel text={c.ta} mallikai={c.taMallikai} />} en={c.en} />
                        </dt>
                        <dd className="font-medium">
                          {c.name!.en ? (
                            <Localized
                              ta={<MallikaiText unicode={c.name!.text} mallikai={c.name!.mallikai} className="text-lg" />}
                              en={<span lang="en">{c.name!.en}</span>}
                            />
                          ) : (
                            <MallikaiText unicode={c.name!.text} mallikai={c.name!.mallikai} className="text-lg" />
                          )}
                          {c.instagram && (
                            <a
                              href={`https://www.instagram.com/${c.instagram}/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-xs font-normal text-muted-foreground hover:text-foreground"
                            >
                              @{c.instagram}
                            </a>
                          )}
                        </dd>
                      </div>
                    ))}
                </dl>

                <div className="mx-auto max-w-xl space-y-1 md:mx-0">
                  <h3 className="text-xs text-muted-foreground">
                    <Localized ta={<TamilLabel text="ஆய்வு ஆதாரங்கள்" mallikai="Ma;T Mjhuq;fs;" />} en="Research references" />
                  </h3>
                  <p className="text-sm">
                    <Localized
                      ta={<TamilLabel text={ANNOUNCEMENT.references.ta} mallikai={ANNOUNCEMENT.references.taMallikai} />}
                      en={<span lang="en">{ANNOUNCEMENT.references.en.join(" · ")}</span>}
                    />
                  </p>
                </div>

                <div className="mx-auto max-w-xl space-y-1 md:mx-0">
                  <h3 className="text-xs text-muted-foreground">
                    <Localized ta={<TamilLabel text="சிறப்பு நன்றி" mallikai="rpwg;G ed;wp" />} en="Special thanks" />
                  </h3>
                  <p className="text-sm italic">
                    <Localized
                      ta={<TamilLabel text={ANNOUNCEMENT.thanks.ta} mallikai={ANNOUNCEMENT.thanks.taMallikai} />}
                      en={<span lang="en">{ANNOUNCEMENT.thanks.en}</span>}
                    />
                  </p>
                </div>
              </section>
            </header>

            {/* On this page the footer sits on the page background, at the end of the column. */}
            <SiteFooter className="relative z-10 mt-12 px-0 [--border:rgb(110_70_60/0.25)] [--muted-foreground:rgb(70_45_40/0.85)]" />
          </ScrollPanel>
        </div>

      </main>
    </div>
  );
}
