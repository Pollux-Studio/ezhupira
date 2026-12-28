import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AmazonSmile } from "@/components/ui/svgs/amazon-smile";
import { isAmazonUrl, isPreorderTime, sellsHere, type Book, type Publisher } from "@/lib/books";
import { cn } from "@/lib/utils";

/**
 * Tamil shown in the Mallikai legacy font (typed in its key code). The Unicode text is
 * kept for screen readers and search.
 */
export function MallikaiText({
  unicode,
  mallikai,
  className,
}: {
  unicode: string;
  mallikai?: string;
  className?: string;
}) {
  if (!mallikai) return <span className={className}>{unicode}</span>;
  return (
    <>
      <span aria-hidden className={cn("font-mallikai font-normal", className)}>
        {mallikai}
      </span>
      <span className="sr-only">{unicode}</span>
    </>
  );
}

/**
 * A Tamil label in Mallikai. Mallikai draws ரூ on the '&' key, so a real '&' is set in the
 * regular font between the Mallikai parts. Mallikai draws small, so it is set a little larger,
 * and it is never uppercased (that would change the key codes, and so the letters).
 */
export function TamilLabel({ text, mallikai }: { text: string; mallikai: string }) {
  const parts = mallikai.split(" & ");
  return (
    <>
      <span aria-hidden className="font-mallikai" style={{ fontSize: "1.3em", lineHeight: 1.4, textTransform: "none", letterSpacing: "normal" }}>
        {parts.map((part, i) => (
          <span key={i}>
            {i > 0 && <span className="font-sans"> &amp; </span>}
            {part}
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

export function BookCover({
  book,
  sizes,
  priority,
  className,
}: {
  book: Book;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!book.cover) return null;
  return (
    <div className={cn("relative aspect-[5/8] w-full overflow-hidden bg-muted", className)}>
      <Image
        src={encodeURI(book.cover)}
        alt={`Cover of ${book.title}`}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
    </div>
  );
}

/** Publisher logo + name (plain, not a link). */
export function PublisherBadge({ publisher, className }: { publisher: Publisher; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <Image src={publisher.logo} alt="" width={24} height={24} className="size-6 rounded-sm" />
      <span>
        <span className="sr-only">Published by </span>
        {publisher.name}
      </span>
    </span>
  );
}

/**
 * Where a book is bought: its own checkout page while upcoming or on sale here, else the
 * external store.
 */
export function BuyButton({ book, className }: { book: Book; className?: string }) {
  // Pre-order until the release time; then the store link (or our own checkout, once priced).
  const preorder = isPreorderTime(book);
  if (preorder || (book.status === "published" && sellsHere(book))) {
    return (
      <Link href={`/books/${book.slug}/preorder`} className={cn(buttonVariants({ size: "lg" }), "gap-1.5", className)}>
        {preorder ? "Pre-order" : "Buy now"}
      </Link>
    );
  }
  if (!book.buyUrl) return null;
  return (
    <a
      href={book.buyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ size: "lg" }), "gap-1.5", className)}
    >
      {isAmazonUrl(book.buyUrl) && <AmazonSmile fill="currentColor" className="h-4 w-auto translate-y-0.5" />}
      {book.buyLabel ?? "Buy now"}
      <ArrowUpRight aria-hidden />
    </a>
  );
}
