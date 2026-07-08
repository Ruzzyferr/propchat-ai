"use client";

import { useEffect, useRef, useState } from "react";
import { getListingById } from "@/lib/listings";
import ListingCard from "@/components/ListingCard";

interface ChatEntry {
  role: "user" | "assistant";
  content: string;
  recommendedIds?: number[];
  mock?: boolean;
}

const STARTERS = [
  "2-bed under $450k?",
  "Anything with a garden?",
  "Best view in the portfolio?",
  "Something for a family of five",
];

const WELCOME: ChatEntry = {
  role: "assistant",
  content:
    "Hi! I'm the Northgate Realty assistant. Ask me anything about our 15 current Austin listings — budget, bedrooms, gardens, views — and I'll point you to the right homes.",
};

export default function Chat() {
  const [entries, setEntries] = useState<ChatEntry[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const thread = threadRef.current;
    if (thread) {
      thread.scrollTo({ top: thread.scrollHeight, behavior: "smooth" });
    }
  }, [entries, busy]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const nextEntries: ChatEntry[] = [
      ...entries,
      { role: "user", content: trimmed },
    ];
    setEntries(nextEntries);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextEntries
            .filter((e) => e !== WELCOME)
            .map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json();
      setEntries((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            typeof data?.reply === "string" && data.reply
              ? data.reply
              : "Sorry, I lost my train of thought — could you ask that again?",
          recommendedIds: Array.isArray(data?.recommendedIds)
            ? data.recommendedIds
            : [],
          mock: Boolean(data?.mock),
        },
      ]);
    } catch {
      setEntries((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I'm having trouble reaching the office right now — please try that once more.",
          recommendedIds: [],
          mock: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const showStarters = entries.length === 1;

  return (
    <section className="chat" aria-label="Chat with the Northgate Realty assistant">
      <header className="chat__header">
        <span className="chat__status" aria-hidden="true" />
        <div>
          <p className="chat__agent">Northgate assistant</p>
          <p className="chat__note">Answers from live listing data</p>
        </div>
      </header>

      <div className="chat__thread" ref={threadRef}>
        {entries.map((entry, i) => (
          <div key={i} className={`msg msg--${entry.role}`}>
            <div className="msg__bubble">
              {entry.mock && (
                <span className="msg__badge">Demo mode — sample response</span>
              )}
              <p>{entry.content}</p>
            </div>
            {entry.recommendedIds && entry.recommendedIds.length > 0 && (
              <div className="msg__cards">
                {entry.recommendedIds.map((id) => {
                  const listing = getListingById(id);
                  return listing ? (
                    <ListingCard key={id} listing={listing} compact />
                  ) : null;
                })}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="msg msg--assistant">
            <div className="msg__bubble msg__bubble--typing" aria-label="Assistant is typing">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </div>
          </div>
        )}
      </div>

      {showStarters && (
        <div className="chat__starters">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              className="chat__starter"
              onClick={() => send(starter)}
              disabled={busy}
            >
              {starter}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat__composer"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          className="chat__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about budget, beds, gardens, views…"
          aria-label="Your message"
          disabled={busy}
        />
        <button className="chat__send" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
