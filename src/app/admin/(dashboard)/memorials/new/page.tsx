import React from "react";
import db from "@/lib/db";
import MemorialForm from "../MemorialForm";

export const dynamic = "force-dynamic";

export default async function NewMemorialPage() {
  const cemeteries = await db.cemetery.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          New Memorial / Section
        </h1>
        <p className="text-sm text-slate-600">
          Associate this dedicated plaque, monument or special area with one of our maintained cemeteries.
        </p>
      </div>

      <MemorialForm cemeteries={cemeteries} />
    </div>
  );
}
