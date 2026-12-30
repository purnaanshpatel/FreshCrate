import type { Metadata } from "next";
import { Suspense } from "react";
import { CrateDetail } from "@/components/crate-detail";

export const metadata: Metadata = { title: "Crate detail" };

async function CrateFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CrateDetail id={id} />;
}

export default function CratePage({ params }: PageProps<"/mandi/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-5xl animate-pulse px-4 pt-10" aria-busy="true" />}>
      <CrateFromParams params={params} />
    </Suspense>
  );
}
