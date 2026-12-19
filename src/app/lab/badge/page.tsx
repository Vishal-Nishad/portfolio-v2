import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/hero/Hero";
import { BadgeLab } from "@/components/lab/BadgeLab";

export const metadata: Metadata = {
  title: "ID badge – preview",
  robots: { index: false, follow: false },
};

/** Preview: the hero with the hanging physics badge in the middle, then the earlier pop-down badge. */
export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  return (
    <>
      <Navbar />
      <Hero badge />
      <BadgeLab autoOpen={open === "1"} />
    </>
  );
}
