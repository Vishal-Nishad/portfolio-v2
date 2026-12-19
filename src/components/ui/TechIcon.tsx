"use client";

import { Icon } from "@iconify/react";

export function TechIcon({ icon, className = "h-5 w-5" }: { icon: string; className?: string }) {
  return <Icon icon={icon} className={className} aria-hidden="true" />;
}
