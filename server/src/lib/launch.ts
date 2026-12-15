// Launch day for pre-orders. Readers pre-order without paying (status "reserved"); when the book
// is out, this fixes the price on each pre-order, lets them pay, and emails the payment link. An
// edition with a store link (the Kindle ebook) isn't paid for here: its readers get that link.
import { setTimeout as wait } from "node:timers/promises";
import { Order, type OrderDoc } from "../models.js";
import { sellsHere, type BookRecord } from "./books.js";
import { sendLaunchEmail } from "./mail.js";

/** Resend allows a couple of requests a second. */
const EMAIL_GAP_MS = 600;

/** Opens payment on every waiting pre-order at today's price. Returns what's wrong, if anything. */
export async function openPayments(book: BookRecord): Promise<string | null> {
  const waiting: Record<string, unknown> = { bookSlug: book.slug, status: "reserved", payOpenAt: null };
  const wanted = (await Order.distinct("editionId").where(waiting)) as string[];
  const editions = wanted.map((id) => ({ id, edition: book.editions?.find((e) => e.id === id) }));
  const unpriced = editions.filter(({ edition }) => !edition || !(edition.url || sellsHere(edition)));
  if (unpriced.length) {
    return `Set a price or a store link first for: ${unpriced.map(({ id, edition }) => edition?.name ?? id).join(", ")}.`;
  }
  for (const { id, edition } of editions) {
    await Order.updateMany(
      { ...waiting, editionId: id },
      {
        $set: { amount: edition!.price ?? 0, payOpenAt: new Date(), ...(edition!.url && { storeUrl: edition!.url }) },
        $push: {
          events: { status: "reserved", note: edition!.url ? "The book is out. You can get your copy now." : "The book is out. You can pay for your copy now." },
        },
      },
    );
  }
  return null;
}

/** Emails the payment link to everyone who can pay and hasn't been emailed. Each goes out once. */
export async function sendLaunchEmails(bookSlug: string) {
  const due = await Order.find({ bookSlug, status: "reserved", payOpenAt: { $ne: null }, launchEmailSentAt: null }, { _id: 1 }).lean();
  for (const { _id } of due) {
    // Claimed before sending, so pressing the button twice can't email anyone twice.
    const order = (await Order.findOneAndUpdate(
      { _id, status: "reserved", launchEmailSentAt: null },
      { $set: { launchEmailSentAt: new Date() } },
      { new: true },
    )) as OrderDoc | null;
    if (!order) continue;
    try {
      await sendLaunchEmail(order);
    } catch (err) {
      console.error(`Launch email for ${order.code} failed:`, err);
      await Order.updateOne({ _id }, { $unset: { launchEmailSentAt: 1 } }); // so it's retried next time
    }
    await wait(EMAIL_GAP_MS);
  }
}
