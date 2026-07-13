"use client";

import React, { useTransition, useRef } from "react";
import { uploadPhotoAction, deletePhotoAction } from "@/app/actions/media";
import { Upload, Trash2, Image as ImageIcon, Loader2 } from "lucide-react";

interface Photo {
  id: string;
  url: string;
  filename: string;
}

interface MediaManagerProps {
  cemeteryId?: string;
  memorialId?: string;
  photos: Photo[];
}

export default function MediaManager({ cemeteryId, memorialId, photos }: MediaManagerProps) {
  const [isPending, startAction] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    if (cemeteryId) formData.append("cemeteryId", cemeteryId);
    if (memorialId) formData.append("memorialId", memorialId);

    startAction(async () => {
      try {
        await uploadPhotoAction(formData);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (error) {
        alert(error instanceof Error ? error.message : "Upload failed.");
      }
    });
  };

  const handleDelete = async (photoId: string) => {
    if (!confirm("Are you sure you want to delete this photo?")) return;

    startAction(async () => {
      try {
        await deletePhotoAction(photoId);
      } catch (error) {
        alert(error instanceof Error ? error.message : "Delete failed.");
      }
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden max-w-3xl">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-serif font-bold text-slate-900">Media & Photo Management</h3>
          <p className="text-xs text-slate-500">Upload images to associate with this location record.</p>
        </div>
        <label className="inline-flex items-center space-x-2 bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors shadow-xs">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>{isPending ? "Uploading..." : "Upload New Photo"}</span>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUpload}
            disabled={isPending}
            accept="image/png, image/jpeg, image/webp, image/gif"
            className="hidden"
          />
        </label>
      </div>

      {/* Grid of images */}
      <div className="p-6">
        {photos.length === 0 ? (
          <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-lg">
            <ImageIcon className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No photos uploaded yet</p>
            <p className="text-xs text-slate-500 mt-1">Images help non-technical users identify this location.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="group relative aspect-video bg-slate-100 rounded-lg border border-slate-200 overflow-hidden shadow-xs hover:border-slate-300 transition-colors"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.filename}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(photo.id)}
                    disabled={isPending}
                    className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors cursor-pointer"
                    title="Delete Photo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="absolute bottom-0 inset-x-0 bg-slate-900/70 p-1.5 text-[10px] text-white truncate text-center">
                  {photo.filename}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
