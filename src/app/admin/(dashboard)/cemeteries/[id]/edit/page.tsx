import React from "react";
import { notFound } from "next/navigation";
import db from "@/lib/db";
import CemeteryForm from "../../CemeteryForm";
import MediaManager from "@/app/admin/(dashboard)/media/MediaManager";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCemeteryPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  const cemetery = await db.cemetery.findUnique({
    where: { id },
    include: {
      photos: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!cemetery) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          Edit Cemetery
        </h1>
        <p className="text-sm text-slate-600">
          Modify the contact details, coordinates, hours, description, and manage related photos.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <CemeteryForm id={id} initialData={cemetery} />

        <MediaManager cemeteryId={id} photos={cemetery.photos} />
      </div>
    </div>
  );
}
