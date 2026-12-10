import { ChatPanel } from "@/components/chat/ChatPanel";

/**
 * Passenger AI chat page: ask RailBondhu AI about trains, fares and
 * bookings. The panel talks to GET /chat/general on the API server.
 */
export default function PassengerChatPage() {
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Passenger</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          RailBondhu AI
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Ask anything about trains, fares, routes or your booking — you
          can also type your question below.
        </p>
      </header>

      <ChatPanel />
    </div>
  );
}
