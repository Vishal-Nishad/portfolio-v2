import type { Metadata } from "next";
import { HeroLab } from "@/components/lab/HeroLab";

export const metadata: Metadata = {
  title: "Hero visual – design options",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <HeroLab />;
}
