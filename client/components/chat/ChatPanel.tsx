"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, SendHorizonal } from "lucide-react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

const SUGGESTIONS = [
  "How do I book a ticket?",
  "How can I cancel or get a refund?",
  "Which payment methods are accepted?",
] as const;

const GREETING: ChatMessage = {
  role: "assistant",
  text: "Hi! I’m RailBondhu AI. Ask me about trains, fares, routes or your booking.",
};

/**
 * Dashboard AI chat: message list + input, wired to GET /chat/general.
 * Keeps only presentation state here — fetching goes through lib/api.
 */
export function ChatPanel() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isStaff = role === "admin" || role === "operator";
  const suggestions = [
    ...SUGGESTIONS,
    ...(session?.user ? ["Show my bookings"] : []),
    ...(isStaff ? ["Show latest payments"] : []),
  ];

  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, sending]);

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || sending) return;

    setMessages((current) => [...current, { role: "user", text }]);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const response = await api.chat.send(text);
      const reply = (response.reply ?? response.message ?? "")
        .replace(/\*\*/g, "")
        .trim();
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: reply || "Sorry, I don’t have an answer for that yet.",
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn’t reach the chat service. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const showSuggestions = messages.length === 1 && !sending;

  return (
    <section
      aria-label="Chat with RailBondhu AI"
      className="flex h-[68vh] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        ref={listRef}
        aria-live="polite"
        className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={cn(
              "flex gap-2.5",
              message.role === "user" ? "flex-row-reverse" : "flex-row",
            )}
          >
            {message.role === "assistant" && (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail/10 text-rail">
                <Bot className="size-4" aria-hidden="true" />
              </span>
            )}
            <p
              className={cn(
                "max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-6",
                message.role === "user"
                  ? "rounded-tr-sm bg-rail text-white"
                  : "rounded-tl-sm bg-slate-100 text-slate-800",
              )}
            >
              {message.text}
            </p>
          </div>
        ))}

        {sending && (
          <div className="flex gap-2.5" aria-label="RailBondhu AI is typing">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail/10 text-rail">
              <Bot className="size-4" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="size-1.5 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: `${dot * 150}ms` }}
                />
              ))}
            </span>
          </div>
        )}

        {showSuggestions && (
          <div className="flex flex-wrap gap-2 pl-10">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void sendMessage(suggestion)}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="border-t border-red-100 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-slate-200 p-3 sm:p-4"
      >
        <label htmlFor="chat-message" className="sr-only">
          Ask RailBondhu AI
        </label>
        <input
          id="chat-message"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about trains, fares, routes…"
          autoComplete="off"
          disabled={sending}
          className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || input.trim() === ""}
          aria-label="Send message"
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-rail text-white shadow-sm transition hover:bg-rail-soft disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        >
          <SendHorizonal className="size-5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
