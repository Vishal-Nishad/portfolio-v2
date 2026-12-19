"use client";

import { useRef } from "react";

/** A surface whose background glows where the cursor is. */
export function SpotlightCard({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}: {
  as?: "div" | "article" | "li";
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  return (
    <Tag
      ref={ref as never}
      onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={`hud spotlight rounded-2xl border border-line bg-elev transition-colors duration-300 hover:border-line-strong ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
