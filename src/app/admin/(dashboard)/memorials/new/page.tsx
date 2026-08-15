import React from "react";
import db from "@/lib/db";
import MemorialForm from "../MemorialForm";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    cemeteryId?: string;
    mapX?: string;
    mapY?: string;
  }>;
}

export default async function NewMemorialPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const prefilledCemeteryId = resolvedSearchParams.cemeteryId || "";
  const prefilledMapX = resolvedSearchParams.mapX ? parseFloat(resolvedSearchParams.mapX) : null;
  const prefilledMapY = resolvedSearchParams.mapY ? parseFloat(resolvedSearchParams.mapY) : null;

  const cemeteries = await db.cemetery.findMany({
    select: { id: true, name: true, plotMapUrl: true, gpsCoordinates: true },
    orderBy: { name: "asc" },
  });

  const initialData = prefilledCemeteryId ? {
    cemeteryId: prefilledCemeteryId,
    name: "",
    locationWithinCemetery: "",
    description: "",
    historicalNotes: "",
    type: "GRAVE", // Default to GRAVE when created directly from plot map
    birthDate: null,
    deathDate: null,
    militaryBranch: null,
    militaryRank: null,
    mapX: prefilledMapX,
    mapY: prefilledMapY,
    findAGraveUrl: null,
  } : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          New Memorial / Section / Veteran Grave
        </h1>
        <p className="text-sm text-slate-600">
          Associate this dedicated plaque, monument, or specific veteran&apos;s grave with one of our maintained cemeteries.
        </p>
      </div>

      <MemorialForm cemeteries={cemeteries} initialData={initialData} />
    </div>
  );
}
