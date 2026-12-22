import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fatigue lab",
  description: "Switch noise filters on and off and see how the size of an alert queue changes.",
};

export default function FatigueLabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
