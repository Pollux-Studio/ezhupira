"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, Check, ChevronRight, ShoppingBag } from "lucide-react";
import { MallikaiText, TamilLabel } from "@/components/book/book-parts";
import { MonoRupee } from "@/components/mono-rupee";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AmazonSmile } from "@/components/ui/svgs/amazon-smile";
import { useLanguage } from "@/lib/language";
import { cn } from "@/lib/utils";

type Format = "hardcopy" | "ebook";

/** One edition of the book (a format in one language), as the dialog shows it. */
export type PreorderEdition = {
  /** The edition's id in the admin, e.g. "hardcopy-english". */
  id: string;
  format: Format;
  /** "Tamil edition" etc.; the Tamil is drawn in Mallikai. */
  label: { en: string; ta: string; taMallikai: string };
  title: { text: string; mallikai?: string };
  /** Formatted price, when the admin has one. */
  price?: string;
  /** Where Continue goes: our checkout, or the store (e.g. Amazon). Unset = can't be picked yet. */
  href?: string;
  /** A pre-order: nothing to pay until the book launches. */
  payLater?: boolean;
  /** href is another site (opens in a new tab). */
  external?: boolean;
  /** When pre-orders are scheduled to open, as text. */
  opensOn?: string;
};

const FORMATS: { id: Format; title: string; description: string; icon: ReactNode }[] = [
  {
    id: "hardcopy",
    title: "Hardcopy",
    description: "Printed paperback, shipped to you",
    icon: <BookOpen aria-hidden className="size-6" />,
  },
  {
    id: "ebook",
    title: "Ebook",
    description: "Kindle ebook on Amazon",
    icon: <AmazonSmile className="mt-1 h-5 w-auto" />,
  },
];

/** The line under an edition's title: its price, where it's sold, or when it opens. */
function status(e: PreorderEdition): ReactNode {
  if (!e.href) {
    if (e.format === "ebook") return "Coming soon on Amazon";
    return e.opensOn ? `Pre-orders open ${e.opensOn}` : "Pre-orders open soon";
  }
  if (e.external) return e.format === "ebook" ? "On Amazon Kindle" : "Sold online";
  if (e.payLater) return "Open for pre-order";
  return <MonoRupee text={e.price ?? ""} />;
}

/**
 * "Pre-order" button ("Buy" once the book is out) that opens a two-step dialog: first hardcopy or ebook, then the edition
 * (e.g. Tamil or English). The editions come from the book in the admin: a hardcopy goes to
 * our checkout with that edition picked; an edition with a store link goes there (the Kindle
 * page on Amazon). Ones not available yet are shown but can't be picked. Headings and buttons
 * are always English; the edition names follow the site language.
 */
export function EditionPreorder({ editions, released = false, className }: { editions: PreorderEdition[]; released?: boolean; className?: string }) {
  const language = useLanguage();
  const [format, setFormat] = useState<Format | null>(null);
  const [selected, setSelected] = useState<string>();
  const shown = format ? editions.filter((e) => e.format === format) : [];
  const chosen = shown.find((e) => e.id === selected && e.href);
  const formats = FORMATS.filter((f) => editions.some((e) => e.format === f.id));
  const t = (label: PreorderEdition["label"]) => (language === "en" ? label.en : <TamilLabel text={label.ta} mallikai={label.taMallikai} />);

  const pickFormat = (next: Format) => {
    setFormat(next);
    setSelected(editions.find((e) => e.format === next && e.href)?.id);
  };

  return (
    <Dialog
      // Start from the first step each time it opens.
      onOpenChange={(open) => {
        if (open) setFormat(null);
      }}
    >
      <DialogTrigger
        render={
          <Button
            size="lg"
            className={cn("gap-1.5 bg-foreground text-background hover:bg-foreground/90", className)}
          />
        }
      >
        <ShoppingBag aria-hidden data-icon="inline-start" />
        {released ? "Buy" : "Pre-order"}
      </DialogTrigger>
      {/* Width set inline: this project's `cn` doesn't merge classes, so sm:max-w-sm would win. */}
      <DialogContent className="gap-5 p-5" style={{ maxWidth: "min(30rem, calc(100% - 2rem))" }}>
        <DialogHeader className="gap-1.5">
          <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">Step {format ? 2 : 1} of 2</p>
          <DialogTitle className="text-lg">{format ? "Choose an edition" : "Choose a format"}</DialogTitle>
          <DialogDescription className="text-sm">
            {format ? `Which edition would you like to ${released ? "buy" : "pre-order"}?` : "Would you like the printed book or the ebook?"}
          </DialogDescription>
        </DialogHeader>

        {!format ? (
          // Step 1: hardcopy or ebook. Picking one moves straight to step 2.
          <div className={cn("grid gap-3", formats.length > 1 && "sm:grid-cols-2")}>
            {formats.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => pickFormat(f.id)}
                className="group flex flex-col gap-3 border p-4 text-left transition-colors outline-none hover:border-foreground hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex h-7 items-start">{f.icon}</span>
                <span className="space-y-1">
                  <span className="flex items-center justify-between gap-2 text-base font-semibold">
                    {f.title}
                    <ChevronRight aria-hidden className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="block text-sm text-muted-foreground">{f.description}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          // Step 2: the edition, in the chosen format.
          <div role="radiogroup" aria-label="Edition" className={cn("grid gap-3", shown.length > 1 && "sm:grid-cols-2")}>
            {shown.map((edition) => {
              const open = !!edition.href;
              const active = edition.id === selected && open;
              return (
                <button
                  key={edition.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!open}
                  onClick={() => setSelected(edition.id)}
                  className={cn(
                    "relative flex flex-col gap-1 border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "border-foreground bg-muted" : "hover:bg-muted/60",
                    !open && "cursor-not-allowed opacity-60 hover:bg-transparent"
                  )}
                >
                  {active && <Check aria-hidden className="absolute top-3 right-3 size-4" />}
                  <span className="text-xs font-medium text-primary">{t(edition.label)}</span>
                  <span className="text-lg leading-snug">
                    <MallikaiText unicode={edition.title.text} mallikai={edition.title.mallikai} className="text-xl" />
                  </span>
                  <span className="text-sm text-muted-foreground">{status(edition)}</span>
                </button>
              );
            })}
          </div>
        )}

        {format && (
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" size="lg" className="gap-1.5" onClick={() => setFormat(null)}>
              <ArrowLeft aria-hidden />
              Back
            </Button>
            {!chosen?.href ? (
              <Button size="lg" disabled className="w-full sm:w-auto">
                Continue
              </Button>
            ) : chosen.external ? (
              <a
                href={chosen.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: "lg" }), "w-full gap-1.5 sm:w-auto")}
              >
                {chosen.format === "ebook" ? "Continue to Amazon" : "Continue"}
                <ArrowUpRight aria-hidden />
              </a>
            ) : (
              <Link href={chosen.href} className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
                Continue
              </Link>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
