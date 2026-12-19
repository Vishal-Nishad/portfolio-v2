import type { Metadata } from "next";
import { RobotsLab } from "@/components/lab/RobotsLab";

export const metadata: Metadata = {
  title: "Hero robot – design options",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RobotsLab />;
}
