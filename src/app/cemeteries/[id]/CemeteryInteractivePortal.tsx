/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useRef, useTransition } from "react";
import { updateMemorialCoordinatesAction } from "@/app/actions/cms";
import {
  Search,
  Award,
  User,
  MapPin,
  Calendar,
  Shield,
  Layers,
  Crosshair,
  ChevronRight,
  Plus,
  Compass,
  Check,
  ExternalLink
} from "lucide-react";
import CemeteryMapboxEngine from "./CemeteryMapboxEngine";

interface RecordItem {
  id: string;
  name: string;
  description: string;
  locationWithinCemetery: string;
  historicalNotes: string;
  type: string;
  birthDate: string | null;
  deathDate: string | null;
  militaryBranch: string | null;
  militaryRank: string | null;
  mapX: number | null;
  mapY: number | null;
  geojson: string | null;
  findAGraveUrl: string | null;
}

interface CemeteryInteractivePortalProps {
  memorials: RecordItem[];
  plotMapUrl: string | null;
  isAuthorized?: boolean;
  cemeteryId?: string;
  cemeteryName?: string;
  gpsCoordinates?: string | null;
}

export default function CemeteryInteractivePortal({
  memorials,
  plotMapUrl,
  isAuthorized = false,
  cemeteryId,
  cemeteryName = "Cemetery Main Grounds",
  gpsCoordinates = null,
}: CemeteryInteractivePortalProps) {
  const [activeTab, setActiveTab] = useState<"ALL" | "GRAVE" | "MEMORIAL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPin, setSelectedPin] = useState<RecordItem | null>(null);
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [draftPin, setDraftPin] = useState<{ x: number; y: number } | null>(null);
  const [selectedAssociateId, setSelectedAssociateId] = useState("");
  const [isPending, startUpdate] = useTransition();

  // Map view toggle: defaults to satellite GPS mode
  const [mapViewType, setMapViewType] = useState<"SATELLITE" | "STATIC">(
    gpsCoordinates ? "SATELLITE" : "STATIC"
  );

  const listRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const unmappedRecords = memorials.filter((m) => m.mapX === null || m.mapY === null);

  // Filters logic
  const filteredRecords = memorials.filter((record) => {
    // Tab filter
    if (activeTab !== "ALL" && record.type !== activeTab) {
      return false;
    }
    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const nameMatch = record.name.toLowerCase().includes(query);
      const descMatch = record.description.toLowerCase().includes(query);
      const locMatch = record.locationWithinCemetery.toLowerCase().includes(query);
      const notesMatch = record.historicalNotes.toLowerCase().includes(query);
      const branchMatch = record.militaryBranch?.toLowerCase().includes(query) || false;
      const rankMatch = record.militaryRank?.toLowerCase().includes(query) || false;
      return nameMatch || descMatch || locMatch || notesMatch || branchMatch || rankMatch;
    }
    return true;
  });

  const handlePinClick = (record: RecordItem) => {
    if (isEditorMode) return; // Ignore pin clicks if placing a draft pin
    setSelectedPin(record);
    // Smooth scroll to the list item
    const element = listRefs.current[record.id];
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("ring-2", "ring-blue-800");
      setTimeout(() => {
        element.classList.remove("ring-2", "ring-blue-800");
      }, 2000);
    }
  };

  const handleCardClick = (record: RecordItem) => {
    if (record.mapX !== null && record.mapY !== null) {
      setSelectedPin(record);
      const mapContainer = document.getElementById("plot-map-container");
      if (mapContainer) {
        mapContainer.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditorMode) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setSelectedPin(null);
    setDraftPin({ x, y });
  };

  const handleAssociatePin = () => {
    if (!selectedAssociateId || !draftPin) return;

    startUpdate(async () => {
      try {
        await updateMemorialCoordinatesAction(selectedAssociateId, draftPin.x, draftPin.y);
        setDraftPin(null);
        setSelectedAssociateId("");
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to associate pin.");
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Search and Filters Segment */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Tab Filters */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "ALL"
                  ? "bg-blue-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Records ({memorials.length})
            </button>
            <button
              onClick={() => setActiveTab("GRAVE")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeTab === "GRAVE"
                  ? "bg-blue-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="h-3.5 w-3.5 text-purple-600" />
              <span>Veteran Graves ({memorials.filter(m => m.type === "GRAVE").length})</span>
            </button>
            <button
              onClick={() => setActiveTab("MEMORIAL")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeTab === "MEMORIAL"
                  ? "bg-blue-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Award className="h-3.5 w-3.5 text-amber-500" />
              <span>Memorial Sites ({memorials.filter(m => m.type === "MEMORIAL").length})</span>
            </button>
          </div>

          {/* Editor Mode Toggle */}
          {isAuthorized && plotMapUrl && (
            <div className="flex items-center space-x-3 bg-blue-50/50 border border-blue-100 p-1.5 rounded-xl">
              <span className="text-xs font-bold text-blue-950 flex items-center">
                <Compass className="h-4 w-4 mr-1 text-blue-900" />
                <span>Map Editor Mode</span>
              </span>
              <button
                type="button"
                aria-label="Map Editor Mode"
                onClick={() => {
                  setIsEditorMode(!isEditorMode);
                  setDraftPin(null);
                  setSelectedPin(null);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  isEditorMode ? "bg-blue-900" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isEditorMode ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          )}

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Search graves, rank, branch, name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-900 text-slate-900 bg-white"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Interactive Plot Map Section */}
      {(plotMapUrl || gpsCoordinates) && (
        <section id="plot-map-container" className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-4">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-serif font-bold text-slate-950 flex items-center">
                <Crosshair className="h-5 w-5 mr-2 text-blue-950" />
                <span>Interactive Cemetery Plot Map</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Navigate veteran resting sites and memorials using either satellite imagery or grid blueprint layouts.
              </p>
            </div>

            {/* Map View Toggle */}
            {plotMapUrl && gpsCoordinates && (
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMapViewType("SATELLITE")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mapViewType === "SATELLITE"
                      ? "bg-blue-950 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Satellite GPS Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapViewType("STATIC")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mapViewType === "STATIC"
                      ? "bg-blue-950 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Static Plot Map Image
                </button>
              </div>
            )}
          </div>

          {/* Conditional Map View Layout Rendering */}
          {mapViewType === "SATELLITE" ? (
            <div className="p-1">
              <CemeteryMapboxEngine
                cemeteryId={cemeteryId || ""}
                cemeteryName={cemeteryName}
                gpsCoordinates={gpsCoordinates}
                memorials={memorials as any}
                isAuthorized={isAuthorized}
              />
            </div>
          ) : (
            /* Map & Detail Container - Static Plot Image Map */
            <div className="grid grid-cols-1 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              {/* Map Area */}
              <div className="lg:col-span-3 p-6 bg-slate-100 flex items-center justify-center relative select-none min-h-[350px]">
                <div
                  onClick={handleMapClick}
                  className={`relative border border-slate-300 rounded-xl overflow-hidden shadow-xs bg-white ${
                    isEditorMode ? "cursor-crosshair" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={plotMapUrl!}
                    alt="Interactive Cemetery Plot Map"
                    className="max-h-[450px] w-auto object-contain pointer-events-none"
                  />

                  {/* Markers Overlay - Solid, Professional GIS Styles */}
                  {memorials
                    .filter((m) => m.mapX !== null && m.mapY !== null)
                    .map((mem) => {
                      const isSelected = selectedPin?.id === mem.id;
                      return (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => handlePinClick(mem)}
                          disabled={isEditorMode} // Disable clicking existing pins in Editor Mode
                          style={{ left: `${mem.mapX}%`, top: `${mem.mapY}%` }}
                          className={`absolute h-6 w-6 -ml-3 -mt-3 flex items-center justify-center transition-transform hover:scale-125 z-10 focus:outline-hidden ${
                            isEditorMode ? "opacity-50" : ""
                          }`}
                          title={mem.name}
                        >
                          <span className={`absolute inline-flex h-5 w-5 rounded-full border border-white shadow-xs ${
                            isSelected
                              ? "bg-red-200/80"
                              : mem.type === "GRAVE"
                              ? "bg-purple-200/80"
                              : "bg-amber-200/80"
                          }`}></span>
                          <div className={`h-3 w-3 rounded-full border border-white shadow-md flex items-center justify-center transition-colors relative z-10 ${
                            isSelected
                              ? "bg-red-600"
                              : mem.type === "GRAVE"
                              ? "bg-purple-700"
                              : "bg-amber-500"
                          }`}>
                            <div className="h-1 w-1 rounded-full bg-white"></div>
                          </div>
                        </button>
                      );
                    })}

                  {/* Draft Pin Overlay - Solid Blue target */}
                  {isEditorMode && draftPin && (
                    <div
                      style={{ left: `${draftPin.x}%`, top: `${draftPin.y}%` }}
                      className="absolute h-6 w-6 -ml-3 -mt-3 flex items-center justify-center z-20 pointer-events-none"
                    >
                      <span className="absolute inline-flex h-5 w-5 rounded-full bg-blue-200/80 border border-white shadow-xs"></span>
                      <div className="h-3 w-3 rounded-full bg-blue-600 border border-white shadow-md flex items-center justify-center">
                        <div className="h-1 w-1 rounded-full bg-white"></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Pin / Editor Sidebar */}
              <div className="p-6 bg-slate-50 flex flex-col justify-between space-y-4">
                <div className="space-y-4 w-full">
                  {isEditorMode ? (
                    // Editor mode active panel
                    <div className="space-y-4">
                      <span className="text-[10px] font-bold text-blue-900 uppercase tracking-widest block">
                        Map Editor Sidebar
                      </span>

                      {draftPin ? (
                        <div className="space-y-4 animate-fadeIn">
                          <div className="bg-blue-900 text-white rounded-xl p-3.5 space-y-1.5 shadow-sm">
                            <h4 className="text-xs font-bold uppercase tracking-wider opacity-90 flex items-center">
                              <Crosshair className="h-3.5 w-3.5 mr-1 text-amber-400" />
                              <span>Placed Draft Pin</span>
                            </h4>
                            <code className="text-xs font-mono font-bold block bg-blue-950/40 p-1 rounded">
                              X: {draftPin.x.toFixed(2)}%, Y: {draftPin.y.toFixed(2)}%
                            </code>
                          </div>

                          {/* Associate Tool */}
                          <div className="space-y-2 border-t border-slate-200 pt-4">
                            <label className="block text-xs font-bold text-slate-700">
                              1. Link to Unmapped Record
                            </label>
                            <select
                              value={selectedAssociateId}
                              onChange={(e) => setSelectedAssociateId(e.target.value)}
                              className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden"
                            >
                              <option value="">-- Choose a Grave or Memorial --</option>
                              {unmappedRecords.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name} ({m.type === "GRAVE" ? "Grave" : "Memorial"})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={handleAssociatePin}
                              disabled={!selectedAssociateId || isPending}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg py-2 text-xs font-semibold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{isPending ? "Saving Pin..." : "Link Selected Record Here"}</span>
                            </button>
                          </div>

                          {/* Create Tool */}
                          <div className="space-y-2 border-t border-slate-200 pt-4">
                            <label className="block text-xs font-bold text-slate-700">
                              2. Create a Brand New Record
                            </label>
                            <a
                              href={`/admin/memorials/new?cemeteryId=${cemeteryId}&mapX=${draftPin.x}&mapY=${draftPin.y}`}
                              className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-lg py-2 text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs text-center block"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Create New Record Here</span>
                            </a>
                          </div>

                          {/* Cancel */}
                          <button
                            type="button"
                            onClick={() => setDraftPin(null)}
                            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 border border-slate-200 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            Cancel Pin Placement
                          </button>
                        </div>
                      ) : (
                        <div className="text-center py-12 text-slate-500 bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-2xs">
                          <Crosshair className="h-8 w-8 text-blue-500 mx-auto" />
                          <h5 className="text-xs font-bold text-slate-900">Place Pin on Map</h5>
                          <p className="text-[10px] text-slate-500 max-w-[180px] mx-auto leading-relaxed">
                            Click any blank spot on the map to set a marker pin for a veteran Rest Site or Monument.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Normal View Sidebar Mode
                    <div className="space-y-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                        Selected Location Detail
                      </span>

                      {selectedPin ? (
                        <div className="space-y-3 animate-fadeIn">
                          <div className="space-y-1">
                            <span className={`inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              selectedPin.type === "GRAVE"
                                ? "bg-purple-100 text-purple-800"
                                : "bg-amber-100 text-amber-800"
                            }`}>
                              {selectedPin.type === "GRAVE" ? <User className="h-2.5 w-2.5" /> : <Award className="h-2.5 w-2.5" />}
                              <span>{selectedPin.type === "GRAVE" ? "Veteran Grave" : "Memorial"}</span>
                            </span>
                            <h4 className="text-base font-serif font-bold text-slate-950 leading-tight">
                              {selectedPin.name}
                            </h4>
                          </div>

                          {selectedPin.type === "GRAVE" && (
                            <div className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-2 shadow-2xs">
                              {selectedPin.militaryRank && (
                                <div className="flex items-center text-slate-700">
                                  <Shield className="h-3.5 w-3.5 mr-2 text-slate-400 shrink-0" />
                                  <span>Rank: <strong>{selectedPin.militaryRank}</strong></span>
                                </div>
                              )}
                              {selectedPin.militaryBranch && (
                                <div className="flex items-center text-slate-700">
                                  <Shield className="h-3.5 w-3.5 mr-2 text-slate-400 shrink-0" />
                                  <span>Branch: <strong>{selectedPin.militaryBranch}</strong></span>
                                </div>
                              )}
                              {(selectedPin.birthDate || selectedPin.deathDate) && (
                                <div className="flex items-center text-slate-700">
                                  <Calendar className="h-3.5 w-3.5 mr-2 text-slate-400 shrink-0" />
                                  <span>
                                    {selectedPin.birthDate ? new Date(selectedPin.birthDate).getFullYear() : "???"}
                                    {" - "}
                                    {selectedPin.deathDate ? new Date(selectedPin.deathDate).getFullYear() : "???"}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <p className="text-xs text-slate-500 leading-normal flex items-start">
                            <MapPin className="h-3.5 w-3.5 mr-1.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>{selectedPin.locationWithinCemetery || "Main Grounds"}</span>
                          </p>

                          <p className="text-xs text-slate-600 line-clamp-4 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                            {selectedPin.description || "No description overview provided yet."}
                          </p>

                          {/* Find a Grave integration link in map tooltip */}
                          {selectedPin.findAGraveUrl && (
                            <div className="pt-2 border-t border-slate-100">
                              <a
                                href={selectedPin.findAGraveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center space-x-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 hover:underline bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 w-full justify-center transition-all"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>View on Find a Grave</span>
                              </a>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-slate-400 space-y-2">
                          <Crosshair className="h-8 w-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-medium">No site pin selected</p>
                          <p className="text-[10px] text-slate-500 max-w-[150px] mx-auto">
                            Click any dot on the map to query specific information.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!isEditorMode && selectedPin && (
                  <button
                    type="button"
                    onClick={() => {
                      const el = listRefs.current[selectedPin.id];
                      el?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className="w-full text-center bg-blue-900 text-white rounded-xl py-2 text-xs font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center space-x-1 cursor-pointer animate-fadeIn"
                  >
                    <span>Read Full Historical Details</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Grid of details list */}
      <section className="space-y-6">
        <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold font-serif text-slate-950 flex items-center">
              <Layers className="h-6 w-6 mr-2 text-amber-500" />
              <span>Resting Sites & Memorials ({filteredRecords.length})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Maintained ledger of veterans&apos; final resting sites and special monuments.
            </p>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 shadow-xs">
            <Award className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium">No matching records found.</p>
            <p className="text-xs text-slate-400 mt-1">Try modifying your search or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filteredRecords.map((mem) => (
              <div
                key={mem.id}
                ref={(el) => {
                  listRefs.current[mem.id] = el;
                }}
                onClick={() => handleCardClick(mem)}
                className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-blue-200 transition-all space-y-4 cursor-pointer relative overflow-hidden group ${
                  mem.mapX !== null && mem.mapY !== null ? "hover:bg-slate-50/35" : ""
                }`}
              >
                {/* Highlight banner/badges */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="text-lg font-bold text-blue-950 font-serif leading-tight">
                        {mem.name}
                      </h4>
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        mem.type === "GRAVE"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {mem.type === "GRAVE" ? <User className="h-2.5 w-2.5" /> : <Award className="h-2.5 w-2.5" />}
                        <span>{mem.type === "GRAVE" ? "Veteran Grave" : "Memorial Site"}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center">
                      <MapPin className="h-3.5 w-3.5 mr-1 text-slate-400" />
                      <span>
                        Location context: <span className="font-semibold text-slate-700">{mem.locationWithinCemetery || "Main Grounds"}</span>
                      </span>
                    </p>
                  </div>

                  {/* Pin status / Action indicator */}
                  <div className="flex items-center space-x-2 self-start sm:self-center">
                    {mem.findAGraveUrl && (
                      <a
                        href={mem.findAGraveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()} // Prevent card mapping trigger
                        className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-150 px-2.5 py-1 rounded-full hover:bg-amber-100 transition-all"
                      >
                        <ExternalLink className="h-3 w-3 text-amber-800 shrink-0" />
                        <span>Find a Grave</span>
                      </a>
                    )}

                    {mem.mapX !== null && mem.mapY !== null ? (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-blue-800 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">
                        <Crosshair className="h-3 w-3 text-blue-800 shrink-0" />
                        <span>Interactive Pin on Map</span>
                      </span>
                    ) : (
                      plotMapUrl && (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                          <span>No Pin Configured</span>
                        </span>
                      )
                    )}
                  </div>
                </div>

                {/* Grave Specific Info panel */}
                {mem.type === "GRAVE" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-150">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Rank</span>
                      <span className="text-xs font-semibold text-slate-800 flex items-center">
                        <Award className="h-3.5 w-3.5 mr-1 text-slate-400 shrink-0" />
                        {mem.militaryRank || "Unknown"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Branch</span>
                      <span className="text-xs font-semibold text-slate-800 flex items-center">
                        <Shield className="h-3.5 w-3.5 mr-1 text-slate-400 shrink-0" />
                        {mem.militaryBranch || "Unknown"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Birth Date</span>
                      <span className="text-xs font-semibold text-slate-800 flex items-center">
                        <Calendar className="h-3.5 w-3.5 mr-1 text-slate-400 shrink-0" />
                        {mem.birthDate ? new Date(mem.birthDate).toLocaleDateString() : "Unknown"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Death Date</span>
                      <span className="text-xs font-semibold text-slate-800 flex items-center">
                        <Calendar className="h-3.5 w-3.5 mr-1 text-slate-400 shrink-0" />
                        {mem.deathDate ? new Date(mem.deathDate).toLocaleDateString() : "Unknown"}
                      </span>
                    </div>
                  </div>
                )}

                {mem.description && (
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/30 p-4 rounded-xl border border-slate-100">
                    {mem.description}
                  </p>
                )}

                {mem.historicalNotes && (
                  <div className="text-xs text-slate-600 bg-amber-50/40 border border-amber-100/70 p-4 rounded-xl leading-relaxed">
                    <span className="font-bold text-amber-900 block mb-1">Historical Notes / Veteran Context</span>
                    {mem.historicalNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
