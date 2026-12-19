import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/space-grotesk";
import "@fontsource/caveat/600.css";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { PROFILE, SKILLS } from "@/data/portfolio";

const title = `${PROFILE.name} | ${PROFILE.role}`;
const description =
  "Backend Engineer building scalable cloud-native platforms with Python, FastAPI and AWS serverless – distributed systems and event-driven microservices for US government ecosystems.";

export const metadata: Metadata = {
  metadataBase: new URL(PROFILE.siteUrl),
  title: { default: title, template: `%s | ${PROFILE.name}` },
  description,
  keywords: [
    PROFILE.name,
    "Backend Engineer",
    "Python",
    "FastAPI",
    "AWS Lambda",
    "Distributed Systems",
    "Event-Driven Microservices",
    "Portfolio",
  ],
  authors: [{ name: PROFILE.name, url: PROFILE.linkedin }],
  openGraph: { title, description, type: "website", url: "/" },
  twitter: { card: "summary_large_image", title, description },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07060d" },
    { media: "(prefers-color-scheme: light)", color: "#f7f7fb" },
  ],
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PROFILE.name,
  jobTitle: PROFILE.role,
  worksFor: { "@type": "Organization", name: PROFILE.company },
  email: `mailto:${PROFILE.email}`,
  url: PROFILE.siteUrl,
  sameAs: [PROFILE.github, PROFILE.linkedin],
  knowsAbout: SKILLS.groups.flatMap((g) => g.items.map((i) => i.name)),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-dvh">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
