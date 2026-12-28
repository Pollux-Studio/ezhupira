export type Publisher = {
  name: string;
  /** Logo in /public. */
  logo: string;
  url?: string;
};

export type Book = {
  /** URL segment for the detail page: /books/[slug]. */
  slug: string;
  /** Title in Unicode (used for screen readers, search and alt text). */
  title: string;
  /**
   * The same title typed in the Mallikai legacy font's key code, for display.
   * Tamil on the site is shown only in Mallikai (see components/site-header.tsx).
   */
  titleMallikai?: string;
  author: string;
  authorMallikai?: string;
  description: string;
  /** The description typed in Mallikai's key code (scripts/to-mallikai.py), when it's Tamil. */
  descriptionMallikai?: string;
  year: string;
  /** Selling price; `note` is shown after it, e.g. "+ shipping". */
  price?: { amount: number; currency: "INR"; note?: string };
  status: "published" | "upcoming";
  /** Release moment for upcoming books (ISO date), set in the admin. */
  releaseAt?: string;
  /** Editions sold through Ezhupira's own checkout, with prices (from the API). */
  editions?: BookEdition[];
  /** Open for pre-orders through Ezhupira (from the API). */
  preorderOpen?: boolean;
  /** Set while pre-orders are scheduled to open later (ISO date), set in the admin. */
  preorderStartsAt?: string;
  /** Cover image in /public, 5:8 portrait. */
  cover?: string;
  publisher?: Publisher;
  /** Where to buy it. */
  buyUrl?: string;
  buyLabel?: string;
  /**
   * Flipbook preview: image URLs (cover, preview pages, end page), rendered from the
   * private PDF by scripts/render-preview.py. Never the full book.
   */
  preview?: string[];
  /** Short facts shown as chips near the title, e.g. "71 pages". */
  highlights?: string[];
  /** Where it ships from / how long, shown under the price. */
  availability?: string;
  /** Extra facts shown on the detail page. `valueMallikai` when the value is Tamil. */
  details?: { label: string; value: string; valueMallikai?: string }[];
};

export const PUBLISHERS = {
  pothi: { name: "Pothi.com", logo: "/pothi_publisher.svg", url: "https://store.pothi.com/" },
} satisfies Record<string, Publisher>;

/**
 * The catalogue as it was before it moved into the database. The site reads books from the
 * API (lib/catalog.ts); this copy is only used if the API can't be reached, so pages still
 * render. Edit books in the admin, not here.
 */
export const fallbackBooks: Book[] = [
  {
    slug: "naan-yaar",
    title: "நான் யார்?",
    titleMallikai: "ehd; ahu;?", // நான் யார்?
    author: "பிரசாந்த்.ஜெ",
    authorMallikai: "gpurhe;j;.n[", // பிரசாந்த்.ஜெ
    // Opening line of the blurb on Pothi. TODO: paste the full blurb (and convert it with
    // `python scripts/to-mallikai.py "<text>"`).
    description:
      "'நான் யார்?' - இது வெறும் கவிதைத் தொகுப்பு அல்ல, ஒவ்வொரு மனிதனும் தனக்குள் தேடும் விடையற்ற கேள்விகளின் தொகுப்பு!",
    descriptionMallikai:
      "'ehd; ahu;?' - ,J ntWk; ftpijj; njhFg;G my;y> xt;nthU kdpjDk; jdf;Fs; NjLk; tpilaw;w Nfs;tpfspd; njhFg;G!",
    year: "2026",
    price: { amount: 118, currency: "INR", note: "+ shipping" },
    status: "published",
    cover: "/Frame 6.jpg",
    publisher: PUBLISHERS.pothi,
    buyUrl:
      "https://store.pothi.com/book/prasanth-j-%E0%AE%A8%E0%AE%BE%E0%AE%A9%E0%AF%8D-%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D/",
    buyLabel: "Buy on Pothi",
    // First 10 pages only (PREVIEW_PAGES in scripts/render-preview.py).
    preview: [
      "/previews/naan-yaar/00-cover.webp",
      ...Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `/previews/naan-yaar/${String(n).padStart(2, "0")}.webp`),
      "/previews/naan-yaar/end.webp",
    ],
    // From the Pothi store page.
    highlights: ["கவிதைத் தொகுப்பு", "71 pages", "Paperback", "Tamil"],
    availability: "Print on demand · dispatched in 5–7 business days",
    details: [
      { label: "Genre", value: "கவிதைத் தொகுப்பு", valueMallikai: "ftpijj; njhFg;G" },
      { label: "Language", value: "Tamil" },
      { label: "Format", value: "Paperback (perfect binding)" },
      { label: "Pages", value: "71" },
      { label: "Size", value: "5 × 8 in" },
      { label: "Interior", value: "Black & white" },
      { label: "Availability", value: "Print on demand · dispatched in 5–7 business days" },
    ],
  },
];

/**
 * Something readers can buy: a format, optionally in one language ("hardcopy-english"). One with
 * `url` is sold elsewhere (e.g. the Kindle ebook on Amazon).
 */
export type BookEdition = {
  id: string;
  format?: "hardcopy" | "ebook";
  language?: string;
  name: string;
  description?: string;
  price: number;
  needsAddress: boolean;
  /** Offered for pre-order while the book is upcoming (set in the admin). */
  preorder?: boolean;
  url?: string;
};

/** Bought through Ezhupira's own checkout (priced, not sold elsewhere). */
export const soldHere = (e: BookEdition) => e.price > 0 && !e.url;

/**
 * Can this edition be ordered here? While the book is upcoming: the ones offered for pre-order
 * (nothing is paid, so no price is needed). Once published: the priced ones. (The API decides; this matches canOrder in server/src/lib/books.ts.)
 */
export const canOrder = (book: Book, e: BookEdition) => (book.status === "upcoming" ? !!e.preorder && !e.url : soldHere(e));

/** Sold through Ezhupira's own checkout (open, with at least one edition priced here). */
export const sellsHere = (book: Book) => !!book.preorderOpen && !!book.editions?.some(soldHere);

/**
 * Out yet? Published, or its release time has passed. An upcoming book switches from pre-order to
 * its store link (e.g. Pothi) at the release time on its own, before the admin sets it to Published.
 * Pages are rebuilt at most a minute after a visit, so the switch shows within about a minute.
 */
export const isReleased = (book: Pick<Book, "status" | "releaseAt">, now = Date.now()) =>
  book.status === "published" || (!!book.releaseAt && new Date(book.releaseAt).getTime() <= now);

/** Taking pre-orders on the site: upcoming and not released yet. */
export const isPreorderTime = (book: Pick<Book, "status" | "releaseAt">) => book.status === "upcoming" && !isReleased(book);

/** An Amazon store link (amazon.in or an amzn.in short link): its buttons carry Amazon's smile. */
export const isAmazonUrl = (url?: string) => !!url && /^https?:\/\/([^/]+\.)?(amazon\.[a-z.]+|amzn\.[a-z]+)\//i.test(url);

/** Dummy products for testing payments (slug starts with "test-"); kept out of search and the FAQ. */
export const isTestBook = (book: Pick<Book, "slug">) => book.slug.startsWith("test-");

/** The next real upcoming book (for the countdown and release date); test books never count. */
export const nextUpcoming = (books: Book[]) => books.find((b) => b.status === "upcoming" && !isTestBook(b));

/** The real upcoming book open for pre-order, if any (the home and profile "Pre-order now"). */
export const openPreorder = (books: Book[]) => books.find((b) => b.status === "upcoming" && b.preorderOpen && !isTestBook(b));

export function formatPrice(price: NonNullable<Book["price"]>) {
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: price.currency,
    maximumFractionDigits: 0,
  }).format(price.amount);
  return price.note ? `${amount} ${price.note}` : amount;
}
