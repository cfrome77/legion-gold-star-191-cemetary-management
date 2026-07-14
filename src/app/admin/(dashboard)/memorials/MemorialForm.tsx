"use client";

import React, { useTransition, useState } from "react";
import { saveMemorialAction } from "@/app/actions/cms";
import { MapPin, FileText, ChevronLeft, Award, Calendar, Shield, Crosshair, Trash2, Link as LinkIcon } from "lucide-react";

interface MemorialFormProps {
  id?: string;
  initialData?: {
    cemeteryId: string;
    name: string;
    locationWithinCemetery: string;
    description: string;
    historicalNotes: string;
    type: string;
    birthDate?: string | null;
    deathDate?: string | null;
    militaryBranch?: string | null;
    militaryRank?: string | null;
    mapX?: number | null;
    mapY?: number | null;
    findAGraveUrl?: string | null;
  };
  cemeteries: {
    id: string;
    name: string;
    plotMapUrl: string | null;
  }[];
}

export default function MemorialForm({ id, initialData, cemeteries }: MemorialFormProps) {
  const [isPending, startSaving] = useTransition();

  const [selectedCemeteryId, setSelectedCemeteryId] = useState(initialData?.cemeteryId || "");
  const [type, setType] = useState(initialData?.type || "MEMORIAL");

  const [mapX, setMapX] = useState<number | null>(initialData?.mapX ?? null);
  const [mapY, setMapY] = useState<number | null>(initialData?.mapY ?? null);

  const selectedCemetery = cemeteries.find((c) => c.id === selectedCemeteryId);
  const plotMapUrl = selectedCemetery?.plotMapUrl || null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (mapX !== null && mapY !== null) {
      formData.set("mapX", mapX.toFixed(2));
      formData.set("mapY", mapY.toFixed(2));
    } else {
      formData.delete("mapX");
      formData.delete("mapY");
    }

    startSaving(() => {
      saveMemorialAction(id || null, formData).catch((error) => {
        alert(error instanceof Error ? error.message : "Error saving record.");
      });
    });
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMapX(x);
    setMapY(y);
  };

  return (
    <div className="max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center space-x-3">
          <a
            href="/admin/memorials"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600" />
          </a>
          <h2 className="text-xl font-serif font-bold text-slate-900">
            {id ? "Edit Site Record" : "Add New Site Record"}
          </h2>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          {id ? "Updating Existing Entry" : "Creating New Entry"}
        </span>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Record Type Selection */}
          <div className="col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Record Type <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="MEMORIAL"
                  checked={type === "MEMORIAL"}
                  onChange={() => setType("MEMORIAL")}
                  className="h-4 w-4 text-blue-900 border-slate-300 focus:ring-blue-800"
                />
                <span className="text-sm font-medium text-slate-900">Memorial, Monument, or Plaque Section</span>
              </label>

              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="GRAVE"
                  checked={type === "GRAVE"}
                  onChange={() => setType("GRAVE")}
                  className="h-4 w-4 text-blue-900 border-slate-300 focus:ring-blue-800"
                />
                <span className="text-sm font-medium text-slate-900">Individual Veteran&apos;s Grave</span>
              </label>
            </div>
          </div>

          {/* Associated Cemetery */}
          <div className="col-span-2">
            <label htmlFor="cemeteryId" className="block text-sm font-semibold text-slate-700 mb-1">
              Associated Cemetery <span className="text-red-500">*</span>
            </label>
            <select
              id="cemeteryId"
              name="cemeteryId"
              required
              value={selectedCemeteryId}
              onChange={(e) => {
                const newCemeteryId = e.target.value;
                setSelectedCemeteryId(newCemeteryId);
                const newCemetery = cemeteries.find((c) => c.id === newCemeteryId);
                if (!newCemetery?.plotMapUrl) {
                  setMapX(null);
                  setMapY(null);
                }
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-800"
            >
              <option value="" disabled>-- Select a Cemetery --</option>
              {cemeteries.map((cem) => (
                <option key={cem.id} value={cem.id}>
                  {cem.name}
                </option>
              ))}
            </select>
          </div>

          {/* Record Name */}
          <div className="col-span-2">
            <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1">
              {type === "GRAVE" ? "Veteran's Full Name" : "Memorial / Section Name"} <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              defaultValue={initialData?.name || ""}
              placeholder={type === "GRAVE" ? "e.g. Sgt. John J. Miller" : "e.g. WWII Eternal Flame Memorial"}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
            />
          </div>

          {/* Specific Location Within Cemetery */}
          <div className="col-span-2">
            <label htmlFor="locationWithinCemetery" className="block text-sm font-semibold text-slate-700 mb-1">
              Specific Location Description (Plot, Section, Row, etc.)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="locationWithinCemetery"
                name="locationWithinCemetery"
                type="text"
                defaultValue={initialData?.locationWithinCemetery || ""}
                placeholder="e.g. Section B, Row 3, Plot 14"
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Conditional Veteran Grave Fields */}
          {type === "GRAVE" && (
            <React.Fragment>
              {/* Military Branch */}
              <div>
                <label htmlFor="militaryBranch" className="block text-sm font-semibold text-slate-700 mb-1">
                  Military Branch
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Shield className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="militaryBranch"
                    name="militaryBranch"
                    type="text"
                    defaultValue={initialData?.militaryBranch || ""}
                    placeholder="e.g. US Army, US Navy"
                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              {/* Military Rank */}
              <div>
                <label htmlFor="militaryRank" className="block text-sm font-semibold text-slate-700 mb-1">
                  Military Rank
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Award className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="militaryRank"
                    name="militaryRank"
                    type="text"
                    defaultValue={initialData?.militaryRank || ""}
                    placeholder="e.g. Sergeant, Lieutenant"
                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              {/* Birth Date */}
              <div>
                <label htmlFor="birthDate" className="block text-sm font-semibold text-slate-700 mb-1">
                  Birth Date
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="birthDate"
                    name="birthDate"
                    type="date"
                    defaultValue={initialData?.birthDate || ""}
                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              {/* Death Date */}
              <div>
                <label htmlFor="deathDate" className="block text-sm font-semibold text-slate-700 mb-1">
                  Death Date
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="deathDate"
                    name="deathDate"
                    type="date"
                    defaultValue={initialData?.deathDate || ""}
                    className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>
            </React.Fragment>
          )}

          {/* Interactive Plot Map Coordinate Picker */}
          {plotMapUrl && (
            <div className="col-span-2 border-t border-slate-200 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 flex items-center">
                    <Crosshair className="h-4 w-4 mr-1.5 text-blue-900" />
                    <span>Interactive Plot Map Pinning</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Click anywhere on the cemetery map below to set the precise digital coordinate for this rest site or monument.
                  </p>
                </div>
                {mapX !== null && mapY !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setMapX(null);
                      setMapY(null);
                    }}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-red-600 hover:text-red-700 border border-slate-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Pin</span>
                  </button>
                )}
              </div>

              {/* Map Canvas */}
              <div
                onClick={handleMapClick}
                className="relative border border-slate-300 rounded-xl overflow-hidden cursor-crosshair max-h-[400px] flex items-center justify-center bg-slate-100 select-none group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plotMapUrl}
                  alt="Cemetery Plot Map"
                  className="max-h-[400px] w-auto object-contain pointer-events-none"
                />

                {/* Pulsing overlay instructions if not set */}
                {mapX === null && mapY === null && (
                  <div className="absolute inset-0 bg-slate-900/10 hover:bg-slate-900/20 transition-all flex items-center justify-center">
                    <div className="bg-white/95 px-4 py-2.5 rounded-xl shadow-md text-xs font-semibold text-slate-800 border border-slate-200 flex items-center space-x-2">
                      <Crosshair className="h-4 w-4 text-blue-900 animate-spin" />
                      <span>Click map to place location pin</span>
                    </div>
                  </div>
                )}

                {/* Placed pin - Solid GIS layout */}
                {mapX !== null && mapY !== null && (
                  <div
                    style={{ left: `${mapX}%`, top: `${mapY}%` }}
                    className="absolute h-6 w-6 -ml-3 -mt-3 flex items-center justify-center z-20 pointer-events-none"
                  >
                    <span className="absolute inline-flex h-5 w-5 rounded-full bg-red-200/80 border border-white shadow-xs"></span>
                    <div className="h-3 w-3 rounded-full bg-red-600 border border-white shadow-md flex items-center justify-center">
                      <div className="h-1 w-1 rounded-full bg-white"></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Readonly coordinate display */}
              <div className="flex items-center space-x-4 text-xs font-mono text-slate-600 bg-slate-50 border border-slate-100 p-2.5 rounded-lg">
                <span>Coordinates:</span>
                {mapX !== null && mapY !== null ? (
                  <React.Fragment>
                    <span>X: <strong className="text-slate-900">{mapX.toFixed(2)}%</strong></span>
                    <span>Y: <strong className="text-slate-900">{mapY.toFixed(2)}%</strong></span>
                  </React.Fragment>
                ) : (
                  <span className="italic text-slate-400">No pin placed on map</span>
                )}
              </div>
            </div>
          )}

          {/* Find a Grave URL */}
          <div className="col-span-2 border-t border-slate-200 pt-6">
            <label htmlFor="findAGraveUrl" className="block text-sm font-semibold text-slate-700 mb-1">
              Find a Grave URL
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Link this entry to Find a Grave to let visitors search further details, verify certificates, or view community photo updates.
            </p>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LinkIcon className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="findAGraveUrl"
                name="findAGraveUrl"
                type="url"
                defaultValue={initialData?.findAGraveUrl || ""}
                placeholder="https://www.findagrave.com/memorial/..."
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Description */}
          <div className="col-span-2">
            <label htmlFor="description" className="block text-sm font-semibold text-slate-700 mb-1">
              Description
            </label>
            <div className="relative">
              <div className="absolute top-3 left-3 pointer-events-none">
                <FileText className="h-4 w-4 text-slate-400" />
              </div>
              <textarea
                id="description"
                name="description"
                rows={4}
                defaultValue={initialData?.description || ""}
                placeholder={type === "GRAVE" ? "Incorporate general info, local remembrance details, or achievements..." : "Describe this location, monument, plaque, or area..."}
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Historical Notes */}
          <div className="col-span-2">
            <label htmlFor="historicalNotes" className="block text-sm font-semibold text-slate-700 mb-1">
              Historical Notes / Veteran Context
            </label>
            <div className="relative">
              <div className="absolute top-3 left-3 pointer-events-none">
                <Award className="h-4 w-4 text-slate-400" />
              </div>
              <textarea
                id="historicalNotes"
                name="historicalNotes"
                rows={4}
                defaultValue={initialData?.historicalNotes || ""}
                placeholder="Include key dates, military unit efforts, dedication history, or other details..."
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="border-t border-slate-200 pt-6 flex items-center justify-end space-x-3 bg-slate-50/20 -mx-6 -mb-6 p-6">
          <a
            href="/admin/memorials"
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 bg-blue-900 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isPending ? "Saving..." : "Save Record"}
          </button>
        </div>
      </form>
    </div>
  );
}
