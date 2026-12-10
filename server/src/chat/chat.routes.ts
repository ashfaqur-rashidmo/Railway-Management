import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../config/env.ts";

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

chatRouter.get("/general", async (req, res) => {
  try {
    const message =
      typeof req.query.message === "string" && req.query.message.trim()
        ? req.query.message.trim()
        : "Hello, how are you?";

    // Smart FAQ first: instant answer for common questions, no AI call.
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