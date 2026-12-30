import type { Metadata } from "next";
import { MandiBoard } from "@/components/mandi-board";

export const metadata: Metadata = { title: "Try the mandi" };

export default function MandiPage() {
  return <MandiBoard />;
}
