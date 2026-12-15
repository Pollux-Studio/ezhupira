"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BookEditor, fromLocalInput, toLocalInput, toPayload, type BookInput } from "@/components/book-editor";
import { PreordersCard } from "@/components/preorders-card";
import { Badge, Button, Card, ErrorNote, Field, Input, Loading, PageHeader } from "@/components/ui";
import { api, type Book } from "@/lib/api";
import { dateTime, inr, SITE_URL } from "@/lib/format";

const toInput = ({ preorderEnabled: _e, preorderStartsAt: _s, ...b }: Book): BookInput => ({
  ...b,
  details: (b.details ?? []).map((d) => ({ label: d.label, value: d.value })),
  editions: b.editions ?? [],
});

/**
 * Pre-orders for this one book: pick when they start and press "Open pre-orders". They open on
 * the site at that moment (straight away if the time is empty or already passed) and stay open
 * until "Stop pre-orders". While the book is upcoming, readers leave their address and pay
 * nothing, so no price is needed; once it's published they pay right away.
 */
function PreorderCard({ book, onChange }: { book: Book; onChange: (b: Book) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState(toLocalInput(book.preorderStartsAt));
  const upcoming = book.status === "upcoming";
  // Editions ordered here (ones with a store link are sold elsewhere).
  const orderable = book.editions.filter((e) => !e.url && (upcoming ? e.preorder : e.price > 0));
  const on = !!book.preorderEnabled;
  const start = book.preorderStartsAt ? new Date(book.preorderStartsAt) : null;
  const waiting = on && !!start && start.getTime() > Date.now();
  const changed = startsAt !== toLocalInput(book.preorderStartsAt);

  async function save(action: string, body: { preorderOpen: boolean; preorderStartsAt?: string | null }) {
    setBusy(action);
    setError(null);
    try {
      const { book: updated } = await api<{ book: Book }>(`/admin/books/${book.slug}`, { method: "PATCH", body });
      onChange(updated);
      setStartsAt(toLocalInput(updated.preorderStartsAt));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const link = (
    <a href={`${SITE_URL}/books/${book.slug}/preorder`} target="_blank" rel="noreferrer" className="underline">
      /books/{book.slug}/preorder
    </a>
  );

  return (
    <Card className="mb-6 border-brand/30 p-5">
      <div className="flex items-center gap-2">
        <h2 className="font-semibold">Pre-orders</h2>
        {!on ? <Badge>Off</Badge> : waiting ? <Badge tone="warn">Scheduled</Badge> : book.preorderOpen ? <Badge tone="ok">Open</Badge> : <Badge tone="warn">{upcoming ? "Needs an edition" : "Needs a price"}</Badge>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {!on ? (
          <>Pick when pre-orders start and press “Open pre-orders”. They stay open until you stop them.</>
        ) : waiting ? (
          <>
            Open on <strong className="text-ink">{dateTime(book.preorderStartsAt ?? undefined)}</strong> (India time), then stay open until you
            stop them. Readers pre-order at {link}.
          </>
        ) : (
          <>Open since {start ? dateTime(book.preorderStartsAt ?? undefined) : "you turned them on"}, until you stop them. Readers pre-order at {link}.</>
        )}
      </p>
      {upcoming && (
        <p className="mt-1 text-sm text-muted">
          {orderable.length > 0 && <>Editions offered: <strong className="text-ink">{orderable.map((e) => e.name).join(", ")}</strong>. </>}
          Nobody pays until the book launches.
        </p>
      )}
      {orderable.length === 0 && (
        <p className="mt-2 rounded-md bg-warn/10 px-3 py-2 text-sm text-warn">
          {upcoming
            ? "No edition is offered for pre-order yet. Tick “Offer for pre-order” on one under Editions & prices below and save."
            : "No edition sold here has a price, so readers can't check out. Set a price under Editions & prices below and save."}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="Pre-orders start (India time)" hint="Empty = straight away." className="min-w-56 flex-1">
          <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          {!on ? (
            <Button onClick={() => save("open", { preorderOpen: true, preorderStartsAt: fromLocalInput(startsAt) })} disabled={!!busy}>
              {busy === "open" ? "Saving…" : "Open pre-orders"}
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => save("date", { preorderOpen: true, preorderStartsAt: fromLocalInput(startsAt) })}
                disabled={!!busy || !changed}
              >
                {busy === "date" ? "Saving…" : "Save start time"}
              </Button>
              <Button variant="danger" onClick={() => save("stop", { preorderOpen: false })} disabled={!!busy}>
                {busy === "stop" ? "Stopping…" : "Stop pre-orders"}
              </Button>
            </>
          )}
        </div>
      </div>
      <ErrorNote error={error} />
    </Card>
  );
}

export default function EditBookPage() {
  const { slug } = useParams<{ slug: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ books: Book[] }>("/admin/books").then(
      (r) => {
        const found = r.books.find((b) => b.slug === slug);
        if (found) setBook(found);
        else setError("Book not found.");
      },
      (err: Error) => setError(err.message),
    );
  }, [slug]);
  useEffect(load, [load]);

  if (error) return <ErrorNote error={error} />;
  if (!book) return <Loading />;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/books" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Books
      </Link>
      <PageHeader
        title={book.title}
        description={`/books/${book.slug}`}
        action={
          <a href={`${SITE_URL}/books/${book.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted underline hover:text-ink">
            View on site <ExternalLink className="size-3.5" />
          </a>
        }
      />
      {book.status !== "hidden" && <PreorderCard book={book} onChange={setBook} />}
      <PreordersCard book={book} />
      <BookEditor
        initial={toInput(book)}
        isNew={false}
        mallikai={{ title: book.titleMallikai, author: book.authorMallikai }}
        onSave={async (b) => {
          const { book: updated } = await api<{ book: Book }>(`/admin/books/${book.slug}`, { method: "PATCH", body: toPayload(b, false) });
          // Refresh the Mallikai preview and the pre-order card from the saved record.
          const r = await api<{ books: Book[] }>("/admin/books");
          setBook(r.books.find((x) => x.slug === updated.slug) ?? book);
        }}
      />
    </div>
  );
}
