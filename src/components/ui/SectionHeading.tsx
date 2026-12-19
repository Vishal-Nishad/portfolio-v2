import { Reveal } from "./Reveal";

export function SectionHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <Reveal className="mb-6 flex flex-col justify-between gap-5 sm:mb-8 md:flex-row md:items-end">
      <div className="max-w-4xl">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl md:text-5xl">
          {title}
        </h2>
        {subtitle && <p className="mt-2 text-base leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {children}
    </Reveal>
  );
}
