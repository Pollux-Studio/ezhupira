import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { rememberAddress } from "../lib/addresses.js";
import { canOrder, findEdition, isPreorder, listPublicBooks } from "../lib/books.js";
import { env } from "../env.js";
import { requireAuth } from "../lib/auth.js";
import { createOrder, getOrder, normalizePhone } from "../lib/cashfree.js";
import { cashfreeRef, newCashfreeRef, newStampToken, ownerView, syncFromCashfree, trackingView } from "../lib/orders.js";
import { sendReservationConfirmation } from "../lib/mail.js";
import { nextOrderCode, Order, User, type OrderDoc } from "../models.js";

export const ordersRouter = Router();

// Counted per signed-in reader, not per IP address: Indian mobile networks put thousands of people
// behind one address. Always used after requireAuth.
const checkoutLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.session!.userId,
  message: { error: "Too many tries. Please wait a few minutes and try again." },
});
const trackLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

/** Editions and prices, so the website shows exactly what will be charged. */
ordersRouter.get("/catalog", async (_req, res) => {
  const books = await listPublicBooks();
  res.json({
    cashfreeMode: env.CASHFREE_ENV,
    // Only editions ordered here (not ones sold elsewhere, like Kindle on Amazon). `payLater`:
    // a pre-order, placed without paying.
    books: books.map((b) => ({
      slug: b.slug,
      title: b.title,
      onSale: b.preorderOpen,
      payLater: isPreorder(b),
      editions: b.editions.filter((e) => canOrder(b, e)),
    })),
  });
});

/** Every book on the site (the website and admin read the catalogue from here). */
ordersRouter.get("/books", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=30");
  res.json({ books: await listPublicBooks() });
});

const addressSchema = z.object({
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code"),
});

const createSchema = z.object({
  bookSlug: z.string(),
  editionId: z.string(),
  name: z.string().trim().min(3, "Enter your full name").max(100),
  phone: z.string().trim(),
  address: addressSchema.optional(),
});

/**
 * Place an order. For an upcoming book it's a pre-order: saved as "reserved" with nothing to pay
 * until launch (see lib/launch.ts). Otherwise it starts checkout: a pending order with a Cashfree
 * payment session.
 */
ordersRouter.post("/orders", requireAuth, checkoutLimit, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid order." });
  const { bookSlug, editionId, name, address } = parsed.data;

  const found = await findEdition(bookSlug, editionId);
  if (!found) {
    return res.status(400).json({ error: "This edition isn't open for orders yet." });
  }
  if (found.edition.needsAddress && !address) return res.status(400).json({ error: "Please add a shipping address." });

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return res.status(400).json({ error: "Enter a valid mobile number, with the right country code." });

  const user = await User.findById(req.session!.userId);
  if (!user) return res.status(401).json({ error: "Please sign in." });

  const details = {
    item: { title: found.book.title, edition: found.edition.name },
    amount: found.edition.price,
    customer: { name, email: user.email, phone },
    shippingAddress: found.edition.needsAddress ? address : undefined,
  };
  // Save the shipping address to the reader's address book for next time. A problem here
  // must never stop the order.
  const saveAddress = async (code: string) => {
    if (!details.shippingAddress) return;
    await rememberAddress(user.id, { name, phone, ...details.shippingAddress }).catch((err) => console.error(`Saving address for ${code} failed:`, err));
  };

  if (isPreorder(found.book)) {
    // One pre-order per edition: sending the form again updates the address on the first one.
    const updated = await Order.findOneAndUpdate(
      { user: user._id, bookSlug, editionId, status: "reserved" },
      { $set: details, $push: { events: { status: "reserved", note: "Pre-order details updated" } } },
      { new: true },
    );
    if (updated) {
      await saveAddress(updated.code);
      return res.json({ code: updated.code, reserved: true });
    }
    const reserved = (await Order.create({
      code: await nextOrderCode(),
      user: user._id,
      bookSlug,
      editionId,
      ...details,
      status: "reserved",
      reservedAt: new Date(),
      stampToken: newStampToken(),
      events: [{ status: "reserved", note: "Pre-order placed. Nothing to pay until the book launches." }],
    })) as OrderDoc;
    await saveAddress(reserved.code);
    // Not awaited: the pre-order is saved either way, and the reader shouldn't wait for the email.
    sendReservationConfirmation(reserved)
      .then(() => Order.updateOne({ _id: reserved._id }, { $set: { confirmationEmailSentAt: new Date() } }))
      .catch((err) => console.error(`Pre-order email for ${reserved.code} failed:`, err));
    return res.status(201).json({ code: reserved.code, reserved: true });
  }

  const order = await Order.create({
    code: await nextOrderCode(),
    user: user._id,
    bookSlug,
    editionId,
    ...details,
    events: [{ status: "pending", note: "Order placed, awaiting payment" }],
  });
  const ref = newCashfreeRef(order.code);
  await saveAddress(order.code);

  try {
    const cf = await createOrder({
      orderId: ref,
      code: order.code,
      amount: order.amount,
      customer: { id: user._id.toString(), name, email: user.email, phone },
      note: `${found.book.title} · ${found.edition.name}`,
    });
    order.cashfree = { ref, orderId: String(cf.cf_order_id), paymentSessionId: cf.payment_session_id };
    await order.save();
    res.status(201).json({ code: order.code, paymentSessionId: cf.payment_session_id, cashfreeMode: env.CASHFREE_ENV });
  } catch (err) {
    console.error(`Cashfree order for ${order.code} failed:`, err);
    order.status = "failed";
    order.events.push({ status: "failed", note: "Could not start payment" });
    await order.save();
    res.status(502).json({ error: "Couldn't start the payment. Please try again in a minute." });
  }
});

ordersRouter.get("/orders/mine", requireAuth, async (req, res) => {
  const orders = await Order.find({ user: req.session!.userId }).sort({ createdAt: -1 }).limit(50);
  res.json({ orders: orders.map((o) => ownerView(o as OrderDoc)) });
});

async function loadOwnOrder(code: string, session: { userId: string; role: string }) {
  const order = (await Order.findOne({ code: code.toUpperCase() })) as OrderDoc | null;
  if (!order) return null;
  if (session.role !== "admin" && order.user.toString() !== session.userId) return null;
  return order;
}

/** The customer's own order. Pending orders are checked with Cashfree first (the return page). */
ordersRouter.get("/orders/:code", requireAuth, async (req, res) => {
  let order = await loadOwnOrder(String(req.params.code), req.session!);
  if (!order) return res.status(404).json({ error: "Order not found." });
  try {
    order = await syncFromCashfree(order);
  } catch (err) {
    console.error(`Sync ${order.code} failed:`, err);
  }
  // Pre-orders placed before stamps had their own link get one the first time they're opened.
  if (order.reservedAt && !order.stampToken) {
    await Order.updateOne({ _id: order._id, stampToken: { $exists: false } }, { $set: { stampToken: newStampToken() } });
    order = (await Order.findById(order._id)) as OrderDoc;
  }
  res.json({ order: ownerView(order) });
});

/**
 * A pre-order's stamp, for the page its QR code opens. Anyone who scans the stamp sees this, so it
 * gives away only the reader's account name and avatar, and the book: never the order ID, contact
 * or address.
 */
ordersRouter.get("/stamps/:token", async (req, res) => {
  const order = await Order.findOne({ stampToken: String(req.params.token), status: { $ne: "cancelled" } }, { user: 1, bookSlug: 1 }).lean();
  const user = order && (await User.findById(order.user, { name: 1, avatarSeed: 1 }).lean());
  if (!order || !user) return res.status(404).json({ error: "Stamp not found." });
  res.set("Cache-Control", "public, max-age=60");
  res.json({ stamp: { name: user.name, avatarSeed: user.avatarSeed, bookSlug: order.bookSlug } });
});

/**
 * Pay for an order: retry a pending one while its Cashfree session is still open, or start the
 * first payment for a pre-order once the book has launched.
 */
ordersRouter.post("/orders/:code/pay", requireAuth, checkoutLimit, async (req, res) => {
  let order = await loadOwnOrder(String(req.params.code), req.session!);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (order.status === "pending") {
    const cf = await getOrder(cashfreeRef(order));
    if (cf.order_status === "ACTIVE") {
      return res.json({ code: order.code, paymentSessionId: cf.payment_session_id, cashfreeMode: env.CASHFREE_ENV });
    }
    order = await syncFromCashfree(order);
    if (order.status === "cancelled") {
      return res.status(409).json({ error: "This payment window has closed. Please place a new order." });
    }
  }
  if (order.status !== "reserved") return res.status(409).json({ error: `This order is ${order.status}.` });
  if (order.storeUrl) return res.status(409).json({ error: "This edition is bought on the store. Use the link on your order page." });
  if (!order.payOpenAt) return res.status(409).json({ error: "There's nothing to pay yet. We'll write to you when the book launches." });

  // Claim it first, so two clicks can't open two payments for one pre-order.
  const ref = newCashfreeRef(order.code);
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: "reserved" },
    { $set: { status: "pending", "cashfree.ref": ref }, $unset: { "cashfree.lastAttempt": 1 }, $push: { events: { status: "pending", note: "Payment started" } } },
    { new: true },
  );
  if (!claimed) return res.status(409).json({ error: "A payment is already being opened. Please try again in a moment." });
  try {
    const cf = await createOrder({
      orderId: ref,
      code: claimed.code,
      amount: claimed.amount,
      customer: { id: claimed.user.toString(), name: claimed.customer.name, email: claimed.customer.email, phone: claimed.customer.phone },
      note: `${claimed.item?.title} · ${claimed.item?.edition}`,
    });
    await Order.updateOne({ _id: claimed._id }, { $set: { "cashfree.orderId": String(cf.cf_order_id), "cashfree.paymentSessionId": cf.payment_session_id } });
    res.json({ code: claimed.code, paymentSessionId: cf.payment_session_id, cashfreeMode: env.CASHFREE_ENV });
  } catch (err) {
    console.error(`Cashfree order for ${claimed.code} failed:`, err);
    await Order.updateOne(
      { _id: claimed._id, status: "pending", "cashfree.ref": ref },
      { $set: { status: "reserved" }, $push: { events: { status: "reserved", note: "Could not start payment" } } },
    );
    res.status(502).json({ error: "Couldn't start the payment. Please try again in a minute." });
  }
});

/** Public order tracking: order ID + the phone or email used. Same reply for "no order" and "wrong contact". */
ordersRouter.post("/orders/track", trackLimit, async (req, res) => {
  const body = z.object({ code: z.string().trim().min(3).max(20), contact: z.string().trim().min(3).max(120) }).safeParse(req.body);
  const notFound = () => res.status(404).json({ error: "We couldn't find an order with those details." });
  if (!body.success) return notFound();

  const order = (await Order.findOne({ code: body.data.code.toUpperCase() })) as OrderDoc | null;
  if (!order) return notFound();
  const contact = body.data.contact.toLowerCase();
  const phone = normalizePhone(contact);
  const matches = contact === order.customer.email || (phone !== null && phone === order.customer.phone);
  if (!matches) return notFound();
  res.json({ order: trackingView(order) });
});
