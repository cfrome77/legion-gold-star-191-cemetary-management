"use client";

import React, { useTransition, useState } from "react";
import { saveCemeteryAction } from "@/app/actions/cms";
import { MapPin, Info, Phone, Clock, FileText, ChevronLeft, Map as MapIcon, Trash2 } from "lucide-react";

interface CemeteryFormProps {
  id?: string;
  initialData?: {
    name: string;
    address: string;
    gpsCoordinates: string;
    description: string;
    contactInfo: string;
    operatingHours: string;
    status: string;
    plotMapUrl: string | null;
  };
}

export default function CemeteryForm({ id, initialData }: CemeteryFormProps) {
  const [isPending, startSaving] = useTransition();
  const [deletePlotMap, setDeletePlotMap] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialData?.plotMapUrl || null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (deletePlotMap) {
      formData.append("deletePlotMap", "true");
    }
    startSaving(() => {
      saveCemeteryAction(id || null, formData).catch((error) => {
        alert(error instanceof Error ? error.message : "Error saving cemetery.");
      });
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setDeletePlotMap(false);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleRemovePlotMap = () => {
    setDeletePlotMap(true);
    setPreviewUrl(null);
  };

  return (
    <div className="max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center space-x-3">
          <a
            href="/admin/cemeteries"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600" />
          </a>
          <h2 className="text-xl font-serif font-bold text-slate-900">
            {id ? "Edit Cemetery Record" : "Add New Cemetery"}
          </h2>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          {id ? "Updating Existing Entry" : "Creating New Entry"}
        </span>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6" encType="multipart/form-data">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cemetery Name */}
          <div className="col-span-2">
            <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1">
              Cemetery Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={initialData?.name || ""}
                placeholder="e.g. Oakridge Veterans Cemetery"
                className="w-full pl-3 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Address */}
          <div className="col-span-2">
            <label htmlFor="address" className="block text-sm font-semibold text-slate-700 mb-1">
              Physical Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="address"
                name="address"
                type="text"
                required
                defaultValue={initialData?.address || ""}
                placeholder="e.g. 1420 Veterans Memorial Blvd, Oakridge, IL"
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* GPS Coordinates */}
          <div>
            <label htmlFor="gpsCoordinates" className="block text-sm font-semibold text-slate-700 mb-1">
              GPS Coordinates
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Info className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="gpsCoordinates"
                name="gpsCoordinates"
                type="text"
                defaultValue={initialData?.gpsCoordinates || ""}
                placeholder="e.g. 41.8781, -87.6298"
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label htmlFor="status" className="block text-sm font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={initialData?.status || "ACTIVE"}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-800"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE / ARCHIVED</option>
            </select>
          </div>

          {/* Contact Information */}
          <div>
            <label htmlFor="contactInfo" className="block text-sm font-semibold text-slate-700 mb-1">
              Contact Information
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="contactInfo"
                name="contactInfo"
                type="text"
                defaultValue={initialData?.contactInfo || ""}
                placeholder="e.g. Post Commander - (555) 123-4567"
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Operating Hours */}
          <div>
            <label htmlFor="operatingHours" className="block text-sm font-semibold text-slate-700 mb-1">
              Operating Hours
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Clock className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="operatingHours"
                name="operatingHours"
                type="text"
                defaultValue={initialData?.operatingHours || ""}
                placeholder="e.g. Sunrise to Sunset, 8 AM - 6 PM"
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          {/* Cemetery Plot Map Upload */}
          <div className="col-span-2 border-t border-slate-200 pt-6">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Cemetery Plot Map (Image File)
            </label>
            <p className="text-xs text-slate-500 mb-3">
              Upload an old paper map, drawing, or custom satellite image of the plots/sections. This allows interactive coordinate pinning.
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <label className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border border-slate-300 transition-colors">
                <MapIcon className="h-4 w-4 text-slate-600" />
                <span>Choose Plot Map File</span>
                <input
                  type="file"
                  name="plotMap"
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previewUrl && (
                <div className="flex items-center space-x-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Plot Map Preview" className="h-12 w-12 object-cover rounded-md border border-slate-300" />
                  <span className="text-xs text-slate-600 font-medium truncate max-w-xs">Plot Map Active</span>
                  <button
                    type="button"
                    onClick={handleRemovePlotMap}
                    className="p-1.5 hover:bg-red-50 text-red-600 hover:text-red-700 rounded-md transition-colors cursor-pointer"
                    title="Remove Plot Map"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="col-span-2">
            <label htmlFor="description" className="block text-sm font-semibold text-slate-700 mb-1">
              Description / Historical Significance
            </label>
            <div className="relative">
              <div className="absolute top-3 left-3 pointer-events-none">
                <FileText className="h-4 w-4 text-slate-400" />
              </div>
              <textarea
                id="description"
                name="description"
                rows={5}
                defaultValue={initialData?.description || ""}
                placeholder="Write a brief overview of the cemetery's history, active size, design, and significance to the local Legion..."
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="border-t border-slate-200 pt-6 flex items-center justify-end space-x-3 bg-slate-50/20 -mx-6 -mb-6 p-6">
          <a
            href="/admin/cemeteries"
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 bg-blue-900 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isPending ? "Saving..." : "Save Cemetery"}
          </button>
        </div>
      </form>
    </div>
  );
}
