import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm text-accent">404 · route not found</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-fg">This endpoint doesn&apos;t exist.</h1>
        <p className="mt-3 text-muted">The request was routed to a dead-letter queue. Let&apos;s get you back.</p>
        <Link href="/" className="mt-8 inline-flex rounded-xl bg-fg px-5 py-2.5 text-sm font-semibold text-bg">
          Back to home
        </Link>
      </div>
    </main>
  );
}
