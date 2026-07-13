"use client";

import React, { useTransition } from "react";
import { saveMemorialAction } from "@/app/actions/cms";
import { MapPin, FileText, ChevronLeft, Award } from "lucide-react";

interface MemorialFormProps {
  id?: string;
  initialData?: {
    cemeteryId: string;
    name: string;
    locationWithinCemetery: string;
    description: string;
    historicalNotes: string;
  };
  cemeteries: {
    id: string;
    name: string;
  }[];
}

export default function MemorialForm({ id, initialData, cemeteries }: MemorialFormProps) {
  const [isPending, startSaving] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startSaving(() => {
      saveMemorialAction(id || null, formData).catch((error) => {
        alert(error instanceof Error ? error.message : "Error saving memorial.");
      });
    });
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
            {id ? "Edit Memorial Location" : "Add New Memorial Location"}
          </h2>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          {id ? "Updating Existing Entry" : "Creating New Entry"}
        </span>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Associated Cemetery */}
          <div className="col-span-2">
            <label htmlFor="cemeteryId" className="block text-sm font-semibold text-slate-700 mb-1">
              Associated Cemetery <span className="text-red-500">*</span>
            </label>
            <select
              id="cemeteryId"
              name="cemeteryId"
              required
              defaultValue={initialData?.cemeteryId || ""}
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

          {/* Memorial/Location Name */}
          <div className="col-span-2">
            <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1">
              Memorial / Section Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={initialData?.name || ""}
                placeholder="e.g. WWII Eternal Flame Memorial, Section B Row 4"
                className="w-full pl-3 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Location Within Cemetery */}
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
                placeholder="e.g. Near main entrance under the oak trees"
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
                placeholder="Describe this location, monument, plaque, or area..."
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
                placeholder="Include key dates, legion member efforts, dedicated veterans, or restoration details..."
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
            {isPending ? "Saving..." : "Save Memorial"}
          </button>
        </div>
      </form>
    </div>
  );
}
