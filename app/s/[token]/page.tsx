import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MallikaiText } from "@/components/book/book-parts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StampShare } from "@/components/stamp-share";
import { getBook } from "@/lib/catalog";
import { getStamp, stampUrl } from "@/lib/stamp";
import { storyPath } from "@/lib/story";
import background from "@/public/kalaimagal-bg.jpg";

const loadStamp = cache(getStamp);

export async function generateMetadata({ params }: PageProps<"/s/[token]">): Promise<Metadata> {
  const { token } = await params;
  const stamp = await loadStamp(token);
  if (!stamp) return { title: "Stamp not found", robots: { index: false } };
  const title = `${stamp.name} pre-ordered the book`;
  return {
    title,
    description: "See their pre-order stamp.",
    // Personal link: kept out of search. Link previews show the stamp.
    robots: { index: false, follow: true },
    openGraph: { title, images: [{ url: `${stampUrl(token)}/stamp.png`, width: 1000, height: 1000, alt: "Pre-order stamp" }] },
  };
}

/**
 * What a stamp's QR code opens: the reader's story image, ready to share to Instagram. Their
 * friends land here too when they scan it; the book's title leads to its page.
 */
export default async function StampPage({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const stamp = await loadStamp(token);
  if (!stamp) notFound();
  const book = await getBook(stamp.bookSlug);

  return (
    <>
      <SiteHeader />
      <main className="relative isolate flex flex-1 flex-col justify-center overflow-hidden px-4 pt-24 pb-12 sm:pt-28 md:py-10">
        <Image src={background} alt="" fill sizes="100vw" placeholder="blur" className="-z-10 object-cover" />
        <div className="mx-auto grid w-full max-w-3xl items-center gap-8 md:grid-cols-[18rem_1fr] md:gap-12">
          {/* The story as it will look on a phone. */}
          <Image
            src={storyPath(token)}
            alt={`${stamp.name}'s pre-order stamp for ${book?.title ?? "the book"}, as an Instagram story`}
            width={1080}
            height={1920}
            unoptimized
            priority
            className="mx-auto h-auto w-60 rounded-2xl shadow-xl ring-1 ring-foreground/10 md:w-full"
          />
          <div className="space-y-6">
            <div className="space-y-2 text-center md:text-left">
              <p className="text-sm font-medium text-primary">Pre-order stamp</p>
              <h1 className="text-3xl leading-tight font-semibold">{stamp.name} pre-ordered</h1>
              {book && (
                <p className="text-3xl">
                  <Link href={`/books/${book.slug}`} className="underline-offset-4 hover:underline">
                    <MallikaiText unicode={book.title} mallikai={book.titleMallikai} />
                  </Link>
                </p>
              )}
            </div>
            <div className="border bg-background p-4">
              <h2 className="mb-3 text-sm font-semibold">Is this your stamp? Share it</h2>
              <StampShare token={token} link={stampUrl(token)} />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
