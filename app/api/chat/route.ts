import { NextResponse } from "next/server";
import { listings, formatPrice, type Listing } from "@/lib/listings";

export const runtime = "nodejs";

const GEMINI_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";
const REQUEST_TIMEOUT_MS = 20_000;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface BotPayload {
  reply: string;
  recommendedIds: number[];
  mock: boolean;
}

const SYSTEM_PROMPT = `You are the listing assistant for Northgate Realty, a boutique real-estate agency in Austin, TX. You help visitors explore the agency's current portfolio and find homes that match what they need.

Here is the complete, current inventory (JSON). This is the ONLY inventory that exists:

${JSON.stringify(listings, null, 2)}

Rules — follow all of them:
1. Only discuss these 15 listings. Never invent, imagine, or reference any property that is not in the inventory above.
2. Recommend at most 3 listings per reply. Put their numeric ids in "recommendedIds".
3. If the visitor's request is vague (no budget, size, or area preference), ask ONE short clarifying question and recommend nothing or at most one obvious candidate.
4. If nothing matches, say so honestly and suggest the closest alternatives from the inventory instead of stretching the truth.
5. Prices are in USD, sizes in square meters (sqm). Be accurate — quote numbers exactly as they appear in the data.
6. Keep replies conversational and short: 2-4 sentences. Do not repeat full listing details in the text; the UI renders cards for every id in "recommendedIds".
7. Only answer questions about these listings, Austin neighborhoods they sit in, or the buying process in general. Politely decline anything else.

Respond with JSON only, in exactly this shape:
{ "reply": string, "recommendedIds": number[] }`;

/**
 * Deterministic fallback used when there is no API key or the Gemini call
 * fails. Does a small amount of intent matching over the real inventory so
 * the demo still feels alive.
 */
function mockResponse(userMessage: string): BotPayload {
  const text = userMessage.toLowerCase();

  // A budget must look like money: "$450,000", "$450k", "450k", "1.2m"
  const budgetMatch = text.match(/\$\s*(\d[\d,.]*)\s*(k|m)?|(\d[\d,.]*)\s*(k|m)\b/i);
  let budget: number | null = null;
  if (budgetMatch) {
    const raw = parseFloat((budgetMatch[1] ?? budgetMatch[3]).replace(/,/g, ""));
    const unit = (budgetMatch[2] ?? budgetMatch[4] ?? "").toLowerCase();
    budget = unit === "m" ? raw * 1_000_000 : unit === "k" ? raw * 1_000 : raw;
    if (budget < 10_000) budget *= 1_000; // "$450" means 450k in this market
  }

  const bedsMatch = text.match(/(\d+)\s*(?:-|\s)?(?:bed|br|bedroom)/i);
  const minBeds = bedsMatch ? parseInt(bedsMatch[1], 10) : null;

  const wantsGarden = /garden|yard|outdoor|lawn/.test(text);
  const wantsPool = /pool|swim/.test(text);
  const wantsView = /view|skyline|lake/.test(text);

  let pool: Listing[] = [...listings];
  if (budget) pool = pool.filter((l) => l.price <= budget);
  if (minBeds !== null) pool = pool.filter((l) => l.beds >= minBeds);
  if (wantsGarden)
    pool = pool.filter((l) =>
      l.features.some((f) => /garden|yard|lawn/i.test(f))
    );
  if (wantsPool)
    pool = pool.filter((l) => l.features.some((f) => /pool/i.test(f)));
  if (wantsView)
    pool = pool.filter((l) => l.features.some((f) => /view/i.test(f)));

  pool.sort((a, b) => a.price - b.price);
  const picks = pool.slice(0, 3);

  if (picks.length === 0) {
    const cheapest = [...listings].sort((a, b) => a.price - b.price).slice(0, 2);
    return {
      reply:
        "I couldn't find an exact match for that in our current portfolio, but here are the closest options we have right now. Want to tell me a bit more about your budget or must-haves?",
      recommendedIds: cheapest.map((l) => l.id),
      mock: true,
    };
  }

  const hasFilters =
    budget !== null || minBeds !== null || wantsGarden || wantsPool || wantsView;

  if (!hasFilters) {
    return {
      reply:
        "Happy to help you find the right home in Austin! To narrow down our 15 current listings — do you have a rough budget in mind, and how many bedrooms do you need?",
      recommendedIds: [picks[0].id],
      mock: true,
    };
  }

  return {
    reply: `Here ${picks.length === 1 ? "is one home" : `are ${picks.length} homes`} from our portfolio that fit what you described, starting at ${formatPrice(picks[0].price)}. Would you like more detail on any of them?`,
    recommendedIds: picks.map((l) => l.id),
    mock: true,
  };
}

async function callGemini(
  model: string,
  apiKey: string,
  messages: ChatMessage[]
): Promise<Response> {
  return fetch(`${GEMINI_BASE}/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.6,
        maxOutputTokens: 2048,
      },
    }),
  });
}

function sanitizeIds(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  return ids
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && listings.some((l) => l.id === n))
    .slice(0, 3);
}

export async function POST(request: Request) {
  let messages: ChatMessage[] = [];
  try {
    const body = await request.json();
    if (Array.isArray(body?.messages)) {
      messages = body.messages
        .filter(
          (m: ChatMessage) =>
            (m?.role === "user" || m?.role === "assistant") &&
            typeof m?.content === "string" &&
            m.content.trim().length > 0
        )
        .slice(-12); // keep the context window small
    }
  } catch {
    // fall through to validation below
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) {
    return NextResponse.json(
      { error: "Send { messages: [{ role, content }] } with at least one user message." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("gemini: GEMINI_API_KEY is not set at runtime");
    return NextResponse.json(mockResponse(lastUser.content));
  }

  try {
    let response = await callGemini(PRIMARY_MODEL, apiKey, messages);
    if (response.status === 404) {
      response = await callGemini(FALLBACK_MODEL, apiKey, messages);
    }
    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`Gemini responded with ${response.status}: ${errBody.slice(0, 500)}`);
    }

    const data = await response.json();
    const text: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini returned no text candidate");
    }

    const parsed = JSON.parse(text);
    if (typeof parsed?.reply !== "string" || parsed.reply.trim().length === 0) {
      throw new Error("Gemini JSON missing reply");
    }

    const payload: BotPayload = {
      reply: parsed.reply.trim(),
      recommendedIds: sanitizeIds(parsed.recommendedIds),
      mock: false,
    };
    return NextResponse.json(payload);
  } catch (err) {
    // Quota, timeout, network, malformed JSON — the demo must never break.
    console.error("gemini call failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(mockResponse(lastUser.content));
  }
}
