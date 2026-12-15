"use client";

import Link from "next/link";
import { MessageCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorNote, Loading, OrderStatusBadge } from "@/components/ui";
import { api, type Book, type Preorder } from "@/lib/api";
import { date, inr, SITE_URL } from "@/lib/format";

/** Opens WhatsApp with the launch message typed in; you press send there. */
function whatsappLink(p: Preorder) {
  const digits = p.customer.phone.replace(/\D/g, "");
  // Indian numbers are stored as 10 digits, others in full with a "+".
  const to = p.customer.phone.startsWith("+") ? digits : `91${digits}`;
  const text = [
    `Hi ${p.customer.name}, "${p.item.title}" is out now!`,
    p.storeUrl
      ? `You pre-ordered the ${p.item.edition} edition (${p.code}). Get your copy here:`
      : `You pre-ordered the ${p.item.edition} edition (${p.code}). Pay ${inr(p.amount)} here and your copy will be on its way:`,
    p.storeUrl ?? `${SITE_URL}/orders/${p.code}`,
    "Prasanth, Ezhupira",
  ].join("\n\n");
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

/**
 * Everyone who pre-ordered this book. On launch day one button opens payment and emails all of
 * them; WhatsApp messages are sent one by one from the list, and ticked off as they go.
 */
export function PreordersCard({ book }: { book: Book }) {
  const [list, setList] = useState<Preorder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);

  const load = useCallback(
    () =>
      api<{ preorders: Preorder[] }>(`/admin/books/${book.slug}/preorders`).then(
        (r) => setList(r.preorders),
        (err: Error) => setError(err.message),
      ),
    [book.slug],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const reserved = (list ?? []).filter((p) => p.status === "reserved");
  const toEmail = reserved.filter((p) => !p.launchEmailSentAt).length;
  const emailing = reserved.some((p) => p.payOpenAt && !p.launchEmailSentAt);

  // While the emails go out in the background, keep the list up to date.
  useEffect(() => {
    if (!emailing) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [emailing, load]);

  async function launch() {
    if (!window.confirm(`Email the payment link to ${toEmail} reader${toEmail === 1 ? "" : "s"} now? This can't be undone.`)) return;
    setLaunching(true);
    setError(null);
    try {
      await api(`/admin/books/${book.slug}/launch`, { method: "POST" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLaunching(false);
    }
  }

  async function markWhatsapp(p: Preorder, sent: boolean) {
    setError(null);
    try {
      await api(`/admin/orders/${p.code}/whatsapp`, { method: "PATCH", body: { sent } });
      setList((l) => l && l.map((x) => (x.code === p.code ? { ...x, launchWhatsappSentAt: sent ? new Date().toISOString() : undefined } : x)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (!list) return error ? <ErrorNote error={error} /> : <Loading />;
  if (list.length === 0 && book.status !== "upcoming") return null;
  const paid = list.filter((p) => ["paid", "shipped", "delivered"].includes(p.status)).length;

  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Readers who pre-ordered ({list.length})</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {book.status === "upcoming"
              ? "They haven't paid yet. On launch day: set the prices (or the Amazon link for the ebook) and the status to Published below, save, then come back here to send the payment links."
              : `${paid} of ${list.length} paid. “Send payment links” lets everyone pay and emails them. Pressing it again only reaches people who weren't emailed.`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} aria-label="Refresh the list">
            <RefreshCw />
          </Button>
          <Button onClick={launch} disabled={launching || book.status !== "published" || toEmail === 0}>
            {launching ? "Starting…" : toEmail > 0 ? `Send payment links (${toEmail})` : "Send payment links"}
          </Button>
        </div>
      </div>
      <div className="mt-3">
        <ErrorNote error={error} />
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-muted">No pre-orders yet.</p>
      ) : (
        <div className="mt-2 max-h-[32rem] overflow-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">Reader</th>
                <th className="py-2 pr-4 font-medium">Edition</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 font-medium">WhatsApp</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const canPay = !!p.payOpenAt && (p.status === "reserved" || p.status === "pending");
                return (
                  <tr key={p.code} className="border-t border-line align-top">
                    <td className="py-2.5 pr-4">
                      <Link href={`/orders/${p.code}`} className="font-medium hover:text-brand hover:underline">
                        {p.customer.name}
                      </Link>
                      <div className="text-xs text-muted">
                        {p.code} · {date(p.reservedAt)}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">{p.item.edition}</td>
                    <td className="py-2.5 pr-4">
                      <OrderStatusBadge status={p.status} />
                    </td>
                    <td className="py-2.5 pr-4">
                      {p.launchEmailSentAt ? <Badge tone="ok">Sent</Badge> : canPay ? <Badge tone="warn">Not sent</Badge> : <span className="text-muted">–</span>}
                    </td>
                    <td className="py-2.5">
                      {canPay ? (
                        <div className="flex items-center gap-3">
                          <a
                            href={whatsappLink(p)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 underline hover:text-brand"
                          >
                            <MessageCircle className="size-4" /> Message
                          </a>
                          <label className="inline-flex items-center gap-1.5 text-muted">
                            <input
                              type="checkbox"
                              checked={!!p.launchWhatsappSentAt}
                              onChange={(e) => void markWhatsapp(p, e.target.checked)}
                              className="size-4 accent-[var(--brand)]"
                            />
                            Sent
                          </label>
                        </div>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
