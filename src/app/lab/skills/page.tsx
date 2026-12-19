import type { Metadata } from "next";
import { SkillsLab } from "@/components/lab/SkillsLab";

export const metadata: Metadata = {
  title: "Skills – design options",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SkillsLab />;
}
