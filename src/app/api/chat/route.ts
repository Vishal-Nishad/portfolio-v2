import { offlineAnswer } from "@/lib/knowledge";

/**
 * POST /api/chat – answers questions about Vishal from portfolio data.
 * Fully local: no external AI service, no API key, no cost.
 */

const MAX_MESSAGES = 12;
const MAX_CHARS = 1000;

/* Tiny in-memory rate limiter (per server instance). */
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 25;
}

function lastQuestion(body: unknown): string | null {
  if (!body || typeof body !== "object" || !Array.isArray((body as { messages?: unknown }).messages)) return null;
  const raw = (body as { messages: unknown[] }).messages.slice(-MAX_MESSAGES);
  const last = raw[raw.length - 1] as { role?: unknown; content?: unknown } | undefined;
  if (!last || last.role !== "user" || typeof last.content !== "string") return null;
  const text = last.content.trim().slice(0, MAX_CHARS);
  return text || null;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const question = lastQuestion(body);
  if (!question) return Response.json({ error: "Invalid messages" }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return Response.json({ error: "Too many questions – please try again in a few minutes." }, { status: 429 });
  }

  return new Response(offlineAnswer(question), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
