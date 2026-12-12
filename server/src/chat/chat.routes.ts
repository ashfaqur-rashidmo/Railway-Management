import { GoogleGenAI } from "@google/genai";
import { Router, type Response } from "express";
import { ObjectId } from "mongodb";
import { getGeminiKey } from "../config/env.ts";
import { db } from "../db.ts";
import type { SessionUser } from "../middleware/auth.ts";

export const chatRouter = Router();

const env = getGeminiKey();

// Smart FAQ: common questions answered instantly from this list; anything
// else falls through to Gemini with the system instruction below.
const FAQ_RULES: { keywords: string[]; answer: string }[] = [
  {
    keywords: ["refund", "cancel my", "cancel ticket", "cancel booking", "cancellation"],
    answer:
      "To cancel or ask for a refund, open Dashboard → My bookings and check your booking status, or contact support at support@railbondhu.com with your PNR. Refund eligibility and charges follow the refund policy shown before you pay.",
  },
  {
    keywords: ["pnr", "e-ticket", "eticket", "my ticket", "download ticket"],
    answer:
      "After a successful payment your e-ticket shows a PNR code. You can reopen it any time from Dashboard → My tickets (or “View in My bookings” on the ticket page) — show it at the gate together with your ID.",
  },
  {
    keywords: ["payment method", "pay with", "bkash", "nagad", "rocket", "sslcommerz", "how to pay", "how do i pay"],
    answer:
      "Payments are completed on SSLCommerz’s secure gateway, which accepts Visa, Mastercard, Amex, bKash, Nagad, Rocket and net banking. RailBondhu never sees your card number or PIN.",
  },
  {
    keywords: ["how do i book", "how to book", "book a ticket", "buy a ticket", "booking process"],
    answer:
      "Booking takes four steps: 1) Search trains by station and date. 2) Choose your class, coach and seats. 3) Enter passenger details exactly as on ID. 4) Pay on SSLCommerz — your e-ticket with PNR appears right after payment.",
  },
  {
    keywords: ["fare", "price", "how much", "cost"],
    answer:
      "Fares are shown per class on every search result and are per passenger — the total (fare × seats) is always shown before you pay, with no hidden charges at checkout.",
  },
  {
    keywords: ["train time", "schedule", "timetable", "departure time", "when does"],
    answer:
      "Exact departure and arrival times depend on your station and date — search trains on RailBondhu and every result shows its live times for that day. Gates typically close 10 minutes before departure.",
  },
  {
    keywords: ["contact", "support", "help desk", "customer care"],
    answer:
      "You can reach us at support@railbondhu.com, or use the Help centre in your dashboard. For a booking question, please include your PNR if you have one.",
  },
];

function findFaqAnswer(message: string): string | null {
  const normalized = message.toLowerCase();
  const rule = FAQ_RULES.find((faq) =>
    faq.keywords.some((keyword) => normalized.includes(keyword)),
  );
  return rule?.answer ?? null;
}

const SYSTEM_INSTRUCTION = [
  "You are RailBondhu AI, the assistant on the RailBondhu Bangladesh Railway ticket booking website.",
  "Answer helpfully and briefly about trains, fares, routes, booking steps, payments (SSLCommerz), e-tickets/PNR and refunds.",
  "Do not invent live schedules or prices: for exact trains, times and fares, tell the user to search on the site by station and date.",
].join(" ");

const ai = new GoogleGenAI({
  apiKey: env.getGeminiKey
});

// --- Role-aware data answers (passenger: own bookings; staff: latest payments) ---

type ChatBooking = {
  _id?: ObjectId;
  trainName?: string;
  date?: string;
  status?: string;
  pnr?: string;
  seats?: string[];
  totalAmount?: number;
  passengers?: { fullName?: string }[];
  contact?: { email?: string; mobile?: string };
  createdAt?: Date;
};

type ChatPayment = {
  _id?: ObjectId;
  bookingId?: ObjectId;
  tranId?: string;
  amount?: number;
  status?: string;
  paidWith?: string | null;
  paymentMethod?: string | null;
  pnr?: string | null;
  createdAt?: Date;
};

function formatWhen(value?: Date | string): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

async function latestPaymentLine(bookingId: ObjectId): Promise<string | null> {
  const payment = await db
    .collection<ChatPayment>("payments")
    .findOne({ bookingId }, { sort: { createdAt: -1 } });
  if (!payment) return null;
  const method = payment.paidWith || payment.paymentMethod || "SSLCommerz";
  return `Latest payment: ${payment.status} · ৳${payment.amount} via ${method}`;
}

/** The signed-in passenger's own bookings, newest first. */
async function ownBookingsAnswer(email: string): Promise<string> {
  const bookings = await db
    .collection<ChatBooking>("bookings")
    .find({ "contact.email": email.toLowerCase() })
    .sort({ createdAt: -1 })
    .limit(5)
    .toArray();

  if (bookings.length === 0) {
    return `You have no bookings under ${email} yet. Search trains to book your first trip!`;
  }

  const lines: string[] = [`Your latest bookings (for ${email}):`];
  for (const booking of bookings) {
    const pnr = booking.pnr ? `, PNR ${booking.pnr}` : "";
    lines.push(
      `• ${booking.trainName ?? "Train"} on ${booking.date ?? "?"} — ${booking.status ?? "?"}${pnr}, seats ${(booking.seats ?? []).join(", ")}, ৳${booking.totalAmount}`,
    );
    if (booking._id) {
      const paymentLine = await latestPaymentLine(booking._id);
      if (paymentLine) lines.push(`  ${paymentLine}`);
    }
  }
  return lines.join("\n");
}

/** Latest payments platform-wide, with the paying traveller's details. */
async function latestPaymentsAnswer(limit = 5): Promise<string> {
  const payments = await db
    .collection<ChatPayment>("payments")
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  if (payments.length === 0) {
    return "No payments have been recorded yet.";
  }

  const lines: string[] = [`Latest ${payments.length} payment${payments.length === 1 ? "" : "s"}:`];
  for (const payment of payments) {
    const booking = payment.bookingId
      ? await db.collection<ChatBooking>("bookings").findOne({ _id: payment.bookingId })
      : null;
    const traveller = booking?.passengers?.map((p) => p.fullName).filter(Boolean).join(", ") || "Unknown traveller";
    const email = booking?.contact?.email ?? "";
    const method = payment.paidWith || payment.paymentMethod || "SSLCommerz";
    lines.push(
      `• ৳${payment.amount} (${payment.status}) via ${method} — ${traveller}${email ? ` (${email})` : ""}, ${formatWhen(payment.createdAt)}${payment.pnr ? `, PNR ${payment.pnr}` : ""}`,
    );
  }
  return lines.join("\n");
}

/**
 * Answers personal-data questions from the database instead of the AI.
 * Passengers only ever see their own bookings/payments (matched by the
 * session email); operators/admins additionally see latest payments.
 * Returns null when the question is not a data question.
 */
async function findDataAnswer(
  message: string,
  user: SessionUser | null,
): Promise<string | null> {
  const text = message.toLowerCase();
  const wantsBookings = /(my booking|my ticket|my trip|my pnr|my reservation|show.*booking)/.test(text);
  const wantsLatestPayments = /(latest payment|recent payment|last payment|today'?s payment|payments? received|who paid|latest transaction)/.test(text);
  const wantsOwnPayment = /(my payment|did i pay|have i paid|payment status)/.test(text);

  if (!wantsBookings && !wantsLatestPayments && !wantsOwnPayment) return null;

  if (!user?.email) {
    return "Please log in first — then I can show your bookings and payment details here.";
  }

  const isStaff = user.role === "ADMIN" || user.role === "OPERATOR";

  if (wantsLatestPayments && isStaff) {
    return latestPaymentsAnswer();
  }
  // Passengers (and staff asking about themselves) get their own records.
  return ownBookingsAnswer(user.email);
}

function sessionUser(res: Response): SessionUser | null {
  return (res.locals as { user?: SessionUser }).user ?? null;
}

chatRouter.get("/general", async (req, res) => {
  try {
    const message =
      typeof req.query.message === "string" && req.query.message.trim()
        ? req.query.message.trim()
        : "Hello, how are you?";

    // Personal data first: signed-in passengers see their own bookings,
    // operators/admins can ask for the latest payments (from the DB).
    const dataAnswer = await findDataAnswer(message, sessionUser(res));
    if (dataAnswer) {
      return res.send({ message: dataAnswer, source: "data" });
    }

    // Smart FAQ next: instant answer for common questions, no AI call.
    const faqAnswer = findFaqAnswer(message);
    if (faqAnswer) {
      return res.send({ message: faqAnswer, source: "faq" });
    }

    const interaction = await ai.interactions.create({
      model: env.getGeminiModel ?? "gemini-2.5-flash",
      input: message,
      system_instruction: SYSTEM_INSTRUCTION,
    });

    console.log(interaction.output_text);

    res.send({
      message: interaction.output_text
    });
  } catch (err) {
    console.error("Gemini chat failed:", err);
    res.status(502).json({
      success: false,
      message: "Could not get a response from the chat service.",
      error: err instanceof Error ? err.message : String(err),
    });
  }
});


chatRouter.get("/stream", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");

    res.write("Hello, this is a streaming response from the server.\n");
})