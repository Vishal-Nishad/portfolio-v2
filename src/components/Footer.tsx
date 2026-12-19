import { PROFILE } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 text-center sm:px-6">
        <p className="font-mono text-xs text-faint">
          © {new Date().getFullYear()} {PROFILE.name}
          <span className="px-2">·</span>
          Designed &amp; Built Entirely from Scratch by Me
        </p>
      </div>
    </footer>
  );
}
