"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

/** A project's data flow as a pipeline; a highlight travels through the stages. */
export function ArchitectureFlow({ nodes }: { nodes: string[] }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % (nodes.length + 2)), 750);
    return () => clearInterval(t);
  }, [nodes.length]);

  return (
    <div className="rounded-xl border border-line bg-sunken p-4">
      <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-faint">
        <span>System architecture</span>
        <span className="flex items-center gap-1.5 text-ok">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" /> data flow
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {nodes.map((n, i) => {
          const on = i < step;
          return (
            <div key={n} className="flex items-center gap-1.5">
              <span
                className={`rounded-md border px-2.5 py-1 font-mono text-[11.5px] transition-colors duration-300 ${
                  on ? "border-accent/70 bg-accent/10 text-fg" : "border-line-strong bg-elev text-muted"
                }`}
              >
                {n}
              </span>
              {i < nodes.length - 1 && (
                <ArrowRight className={`h-3.5 w-3.5 transition-colors duration-300 ${i < step - 1 ? "text-accent" : "text-faint"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
