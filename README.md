# PropChat AI

An AI listing assistant for real-estate agencies, built as a working demo around a fictional Austin, TX agency ("Northgate Realty").

The business case is simple: buyers ask the same questions at all hours — *"Do you have a 2-bed under $450k?"*, *"Anything with a garden?"* — and every unanswered question is a lead that cools off. PropChat AI answers buyer questions 24/7 **from your own listing data**: it only knows the agency's actual inventory, recommends matching properties, and never invents listings.

**Live demo:** _deploying — link coming soon_

## Features

- **Chat assistant grounded in real inventory** — 15 sample Austin listings are injected into the model's system prompt; the bot can only discuss those.
- **Structured recommendations** — the model returns JSON (`{ reply, recommendedIds }`), and the UI renders matching listing cards directly inside the conversation.
- **Guardrails in the prompt** — max 3 recommendations per reply, clarifying questions when the request is vague, honest "no match" answers, no invented properties.
- **Graceful demo mode** — if the API key is missing or the Gemini call fails or times out, the API falls back to a deterministic matcher over the same listing data and the UI shows a "Demo mode" badge. The demo never surfaces a raw error.
- **Zero external assets** — listing "photos" are CSS gradient cards; fonts are self-hosted at build time. No CDNs at runtime.
- Responsive layout, keyboard-accessible chat, reduced-motion support.

## How it works

1. The Next.js route handler at `app/api/chat/route.ts` receives the chat history.
2. It calls the Google Gemini REST API (`gemini-2.5-flash`, falling back to `gemini-2.0-flash` on 404) server-side — the API key never reaches the browser.
3. The full 15-listing inventory is inlined into the system prompt, and `responseMimeType: "application/json"` forces a structured reply: `{ "reply": string, "recommendedIds": number[] }`.
4. Recommended ids are validated against the inventory server-side, then rendered as property cards beneath the bot's message.
5. On any failure (no key, quota, timeout, malformed output) the route returns a realistic canned response with `mock: true` instead of an error.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, TypeScript)
- Tailwind CSS 4 + hand-written design system (CSS custom properties)
- Google Gemini REST API (no SDK — one `fetch` call)
- No database — inventory lives in `data/listings.json`

## Run locally

```bash
git clone https://github.com/Ruzzyferr/propchat-ai.git
cd propchat-ai
npm install
cp .env.example .env.local   # then add your key, see below
npm run dev
```

Open http://localhost:3000.

## Environment

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio API key ([get one here](https://aistudio.google.com/apikey)). Optional — without it the app runs in demo mode with sample responses. |

Copy `.env.example` to `.env.local` and fill in the key. `.env.local` is gitignored.

---

Built by [Ruzzyferr](https://github.com/Ruzzyferr) — full-stack & AI integration developer.
