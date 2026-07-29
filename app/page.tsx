import type { Metadata } from "next";
import { Portal } from "./components/Portal";

export const metadata: Metadata = {
  title: "JIT Forge Lab",
  description:
    "A tested reference portal for policy-controlled, time-bounded cloud access.",
};

export default function Home() {
  return <Portal />;
}
