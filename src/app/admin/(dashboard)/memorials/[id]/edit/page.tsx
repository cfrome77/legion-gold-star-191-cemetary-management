import React from "react";
import { notFound } from "next/navigation";
import db from "@/lib/db";
import MemorialForm from "../../MemorialForm";
import MediaManager from "@/app/admin/(dashboard)/media/MediaManager";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditMemorialPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  const [memorial, cemeteries] = await Promise.all([
    db.memorial.findUnique({
      where: { id },
      include: {
        photos: {
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    db.cemetery.findMany({
      select: { id: true, name: true, plotMapUrl: true, gpsCoordinates: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!memorial) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          Edit Memorial / Veteran Grave
        </h1>
        <p className="text-sm text-slate-600">
          Modify the name, location context, type, coordinates, description, historical notes, and manage associated photos.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <MemorialForm id={id} initialData={memorial} cemeteries={cemeteries} />

        <MediaManager memorialId={id} photos={memorial.photos} />
      </div>
    </div>
  );
}
