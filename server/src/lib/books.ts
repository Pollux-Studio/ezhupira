// The catalogue lives in MongoDB (edited in the admin). This file seeds it on first start,
// fills in the Mallikai key-code fields, and shapes books for the website.
import { Book } from "../models.js";
import { mallikaiOrNull } from "./mallikai.js";

type Maybe<T> = T | null | undefined;
/** A book as a plain object (from .lean() or a request), not a Mongoose document. */
export type BookRecord = {
  _id?: unknown;
  slug: string;
  title: string;
  titleMallikai?: Maybe<string>;
  author: string;
  authorMallikai?: Maybe<string>;
  description?: Maybe<string>;
  descriptionMallikai?: Maybe<string>;
  year?: Maybe<string>;
  status: string;
  releaseAt?: Maybe<Date>;
  displayPrice?: Maybe<{ amount?: Maybe<number>; note?: Maybe<string> }>;
  cover?: Maybe<string>;
  publisher?: Maybe<{ name?: Maybe<string>; logo?: Maybe<string>; url?: Maybe<string> }>;
  buyUrl?: Maybe<string>;
  buyLabel?: Maybe<string>;
  preview?: Maybe<string[]>;
  highlights?: Maybe<string[]>;
  availability?: Maybe<string>;
  details?: Maybe<{ label?: Maybe<string>; value?: Maybe<string>; valueMallikai?: Maybe<string> }[]>;
  editions?: Maybe<EditionRecord[]>;
  preorderOpen?: Maybe<boolean>;
  preorderStartsAt?: Maybe<Date>;
  sortOrder?: Maybe<number>;
  createdAt?: Date;
  updatedAt?: Date;
};

export type EditionRecord = {
  id: string;
  format?: Maybe<string>;
  language?: Maybe<string>;
  name: string;
  description?: Maybe<string>;
  price?: Maybe<number>;
  needsAddress?: Maybe<boolean>;
  preorder?: Maybe<boolean>;
  url?: Maybe<string>;
};

/** Hardcopy or ebook; older editions have no format field, so it's read from the id. */
export const editionFormat = (e: Pick<EditionRecord, "id" | "format">) =>
  (e.format ?? (e.id.startsWith("ebook") ? "ebook" : "hardcopy")) as "hardcopy" | "ebook";

/** Bought through Ezhupira's own checkout: priced, and not sold elsewhere. */
export const sellsHere = (e: EditionRecord) => (e.price ?? 0) > 0 && !e.url;

/**
 * Can this edition be ordered here? While the book is upcoming: the editions ticked for pre-order
 * in the admin (nothing is paid, so they need no price). Once published: the priced ones.
 */
export const canOrder = (book: Pick<BookRecord, "status">, e: EditionRecord) =>
  isPreorder(book) ? !!e.preorder && !e.url : sellsHere(e);

/** Upcoming books take pre-orders (pay at launch); published ones are paid for right away. */
export const isPreorder = (book: Pick<BookRecord, "status">) => book.status === "upcoming";

/** An edition's id from its format and language: "hardcopy", "ebook-english"... */
export function editionId(format: string, language?: Maybe<string>) {
  const lang = (language ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return lang ? `${format}-${lang}` : format;
}

/** What was on the website before books moved into the database. Inserted once, on first start. */
const SEED = [
  {
    slug: "naan-yaar",
    title: "நான் யார்?",
    author: "பிரசாந்த்.ஜெ",
    description:
      "'நான் யார்?' - இது வெறும் கவிதைத் தொகுப்பு அல்ல, ஒவ்வொரு மனிதனும் தனக்குள் தேடும் விடையற்ற கேள்விகளின் தொகுப்பு!",
    year: "2026",
    status: "published",
    displayPrice: { amount: 118, note: "+ shipping" },
    cover: "/Frame 6.jpg",
    publisher: { name: "Pothi.com", logo: "/pothi_publisher.svg", url: "https://store.pothi.com/" },
    buyUrl:
      "https://store.pothi.com/book/prasanth-j-%E0%AE%A8%E0%AE%BE%E0%AE%A9%E0%AF%8D-%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D/",
    buyLabel: "Buy on Pothi",
    preview: [
      "/previews/naan-yaar/00-cover.webp",
      ...Array.from({ length: 10 }, (_, i) => `/previews/naan-yaar/${String(i + 1).padStart(2, "0")}.webp`),
      "/previews/naan-yaar/end.webp",
    ],
    highlights: ["கவிதைத் தொகுப்பு", "71 pages", "Paperback", "Tamil"],
    availability: "Print on demand · dispatched in 5–7 business days",
    details: [
      { label: "Genre", value: "கவிதைத் தொகுப்பு" },
      { label: "Language", value: "Tamil" },
      { label: "Format", value: "Paperback (perfect binding)" },
      { label: "Pages", value: "71" },
      { label: "Size", value: "5 × 8 in" },
      { label: "Interior", value: "Black & white" },
      { label: "Availability", value: "Print on demand · dispatched in 5–7 business days" },
    ],
    editions: [],
    preorderOpen: false,
    sortOrder: 10,
  },
];

/**
 * Pre-orders are live when the admin has switched them on, the start time (if any) has passed,
 * and at least one edition can be ordered here. The switch on with a future start time means
 * "scheduled".
 */
export function preorderLive(b: Pick<BookRecord, "status" | "preorderOpen" | "preorderStartsAt" | "editions">, now = Date.now()) {
  return (
    !!b.preorderOpen &&
    (!b.preorderStartsAt || new Date(b.preorderStartsAt).getTime() <= now) &&
    !!b.editions?.some((e) => canOrder(b, e))
  );
}

/** Fills the Mallikai key-code fields from the Unicode text (null where it can't convert). */
export function withMallikai<T extends Partial<BookRecord>>(data: T): T {
  const out: Record<string, unknown> = { ...data };
  if ("title" in data) out.titleMallikai = mallikaiOrNull(data.title);
  if ("author" in data) out.authorMallikai = mallikaiOrNull(data.author);
  if ("description" in data) out.descriptionMallikai = mallikaiOrNull(data.description);
  if (data.details) {
    out.details = data.details.map((d) => ({ label: d.label, value: d.value, valueMallikai: mallikaiOrNull(d.value) }));
  }
  return out as T;
}

const HARDCOPY = "Printed book, shipped to your address on release day.";
const KINDLE = "Kindle ebook on Amazon.";

/**
 * The upcoming book on the website's announcement page (/parai-isai-kalaignan): one book with a
 * Tamil and an English edition, each as a hardcopy (our checkout) and a Kindle ebook (Amazon,
 * once its link is set). Added once if missing, closed and unpriced; set prices, the Amazon links
 * and the pre-order start time in the admin. Never overwrites a book that already exists.
 */
const ANNOUNCED = [
  {
    slug: "parai-isai-kalaignan",
    title: "பறை இசைக் கலைஞன்",
    author: "பிரசாந்த்.ஜெ",
    description:
      "பறையின் ஒலியை எல்லோரும் கேட்கிறார்கள். அதை இசைக்கும் மனிதனை யாரும் பார்ப்பதில்லை. பறை வளர்ந்ததா? கலைஞன் வாழ்ந்தானா?",
    year: "2027",
    status: "upcoming",
    releaseAt: new Date("2027-01-01T08:00:00+05:30"),
    cover: "/kalaimagal.jpg",
    editions: [
      { id: "hardcopy-tamil", format: "hardcopy", language: "Tamil", name: "Hardcopy · Tamil", description: HARDCOPY, price: 0, needsAddress: true, preorder: true },
      { id: "hardcopy-english", format: "hardcopy", language: "English", name: "Hardcopy · English", description: HARDCOPY, price: 0, needsAddress: true },
      { id: "ebook-tamil", format: "ebook", language: "Tamil", name: "Ebook · Tamil", description: KINDLE, price: 0, needsAddress: false, preorder: true },
      { id: "ebook-english", format: "ebook", language: "English", name: "Ebook · English", description: KINDLE, price: 0, needsAddress: false },
    ],
    preorderOpen: false,
    sortOrder: 0,
  },
];

export async function seedBooks() {
  if (!(await Book.estimatedDocumentCount())) {
    await Book.insertMany(SEED.map((b) => withMallikai(b as Partial<BookRecord>)));
    console.log(`Seeded ${SEED.length} book(s)`);
  }
  for (const book of ANNOUNCED) {
    if (await Book.exists({ slug: book.slug })) continue;
    await Book.create(withMallikai(book as Partial<BookRecord>) as Record<string, unknown>);
    console.log(`Added upcoming book ${book.slug}`);
  }
}

/** The website's Book shape (lib/books.ts there). Nulls become undefined. */
export function publicBook(b: BookRecord) {
  const opt = <T>(v: T | null | undefined) => (v === null ? undefined : v);
  return {
    slug: b.slug,
    title: b.title,
    titleMallikai: opt(b.titleMallikai),
    author: b.author,
    authorMallikai: opt(b.authorMallikai),
    description: b.description ?? "",
    descriptionMallikai: opt(b.descriptionMallikai),
    year: b.year ?? "",
    status: b.status,
    releaseAt: opt(b.releaseAt),
    price: b.displayPrice?.amount ? { amount: b.displayPrice.amount, currency: "INR" as const, note: opt(b.displayPrice.note) } : undefined,
    cover: opt(b.cover),
    publisher: b.publisher?.name ? { name: b.publisher.name, logo: b.publisher.logo ?? "", url: opt(b.publisher.url) } : undefined,
    buyUrl: opt(b.buyUrl),
    buyLabel: opt(b.buyLabel),
    preview: b.preview?.length ? b.preview : undefined,
    highlights: b.highlights?.length ? b.highlights : undefined,
    availability: opt(b.availability),
    details: b.details?.length
      ? b.details.map((d) => ({ label: d.label ?? "", value: d.value ?? "", valueMallikai: opt(d.valueMallikai) }))
      : undefined,
    editions: (b.editions ?? []).map((e) => ({
      id: e.id,
      format: editionFormat(e),
      language: opt(e.language),
      name: e.name,
      description: opt(e.description),
      price: e.price ?? 0,
      needsAddress: !!e.needsAddress,
      preorder: !!e.preorder,
      url: opt(e.url),
    })),
    preorderOpen: preorderLive(b),
    /** Set while pre-orders are scheduled for a later time, so the site can say when they open. */
    preorderStartsAt: b.preorderOpen && !preorderLive(b) ? opt(b.preorderStartsAt) : undefined,
  };
}

/** Books shown on the website (not hidden), in display order. */
export async function listPublicBooks() {
  const books = (await Book.find({ status: { $ne: "hidden" } }).sort({ sortOrder: 1, createdAt: 1 }).lean()) as unknown as BookRecord[];
  return books.map(publicBook);
}

/** True for any book in the catalogue (reviews and the bookshelf accept these). */
export async function isKnownBook(slug: string) {
  return !!(await Book.exists({ slug, status: { $ne: "hidden" } }));
}

/** An edition that can be ordered: only when the book is open for orders and the edition is sold here. */
export async function findEdition(bookSlug: string, editionId: string) {
  const book = (await Book.findOne({ slug: bookSlug }).lean()) as unknown as BookRecord | null;
  const edition = book?.editions?.find((e) => e.id === editionId);
  if (!book || !edition || !preorderLive(book) || book.status === "hidden" || !canOrder(book, edition)) return null;
  return { book, edition: { ...edition, price: edition.price ?? 0, needsAddress: !!edition.needsAddress } };
}
