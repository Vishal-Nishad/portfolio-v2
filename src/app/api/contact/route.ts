import nodemailer, { type Transporter } from "nodemailer";
import { PROFILE } from "@/data/portfolio";

/**
 * POST /api/contact – sends the contact form to Vishal's inbox through Gmail SMTP.
 *
 * Needs (server-only, from .env.local or the host's environment variables):
 *   GMAIL_USER          the Gmail account that sends the email
 *   GMAIL_APP_PASSWORD  that account's App Password (spaces are ignored)
 *   CONTACT_TO          where messages arrive (defaults to PROFILE.email)
 *
 * The visitor's address goes in Reply-To, so pressing Reply answers them directly.
 * Without the Gmail settings it answers 501, and the form falls back to opening the
 * visitor's mail app with everything pre-filled.
 */

const LIMITS = { name: 100, email: 200, subject: 150, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Simple per-visitor rate limit: at most 3 messages per IP per hour.
   It lives in memory, so it resets on restart and is per server instance –
   enough to stop casual spam on a portfolio. */
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return false;
}

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
/** Header values must be single-line. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

let transport: Transporter | null = null;
function getTransport() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  transport ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return { transport, user };
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field.
  if (clean(body.company, 100)) return Response.json({ ok: true });

  const name = oneLine(clean(body.name, LIMITS.name));
  const email = clean(body.email, LIMITS.email);
  const subject =
    oneLine(clean(body.subject, LIMITS.subject)) ||
    `Hello from ${name || "your portfolio"}`;
  const message = clean(body.message, LIMITS.message);

  if (!name || !EMAIL_RE.test(email) || message.length < 10) {
    return Response.json(
      {
        error:
          "Please add your name, a valid email and a message of at least 10 characters.",
      },
      { status: 400 },
    );
  }

  const mail = getTransport();
  if (!mail) return Response.json({ error: "not-configured" }, { status: 501 });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) {
    return Response.json(
      { error: "Too many messages. Please try again in an hour." },
      { status: 429 },
    );
  }

  try {
    const info = await mail.transport.sendMail({
      from: { name: `${name} via Portfolio`, address: mail.user },
      to: process.env.CONTACT_TO?.trim() || PROFILE.email,
      replyTo: { name, address: email },
      subject: `[Portfolio] ${subject}`,
      text: `${message}\n\n– ${name} <${email}>`,
      html: `<p style="white-space:pre-wrap;font-size:15px">${escape(message)}</p><p style="color:#666">– ${escape(name)} &lt;${escape(email)}&gt;</p>`,
    });
    return Response.json({ ok: true, id: info.messageId });
  } catch (err) {
    console.error(
      "[contact] send failed:",
      err instanceof Error ? err.message : err,
    );
    return Response.json(
      { error: "Couldn't send right now. Please email me directly." },
      { status: 502 },
    );
  }
}
