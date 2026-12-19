"use client";

import { useState } from "react";
import { PROFILE } from "@/data/portfolio";

export type ContactStatus = { kind: "idle" | "sending" | "sent" | "error"; note?: string; id?: string };
const EMPTY = { name: "", email: "", subject: "", message: "", company: "" };

/**
 * Contact form state + submit. Posts to /api/contact; if no mail service is configured
 * there (501), opens the visitor's mail app with everything pre-filled instead.
 */
export function useContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<ContactStatus>({ kind: "idle" });

  const field = (k: keyof typeof EMPTY) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.status === 501) {
        const subject = form.subject || `Hello from ${form.name}`;
        const body = `${form.message}\n\n– ${form.name} (${form.email})`;
        window.location.href = `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setStatus({ kind: "sent", note: "Your mail app should open with the message ready to send." });
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't send right now.");
      setForm(EMPTY);
      setStatus({ kind: "sent", note: "Message sent. Thank you!", id: typeof data.id === "string" ? data.id : undefined });
    } catch (err) {
      setStatus({ kind: "error", note: err instanceof Error ? err.message : "Couldn't send right now." });
    }
  };

  const reset = () => setStatus({ kind: "idle" });

  return { form, field, submit, status, reset };
}

/** Copy the email address, falling back to mailto when the clipboard is blocked. */
export function useCopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };
  return { copied, copy };
}
