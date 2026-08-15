/* eslint-disable */
"use client";

import React, { useTransition, useState, useEffect, useRef } from "react";
import { saveMemorialAction } from "@/app/actions/cms";
import {
  MapPin,
  FileText,
  ChevronLeft,
  Award,
  Calendar,
  Shield,
  Crosshair,
  Trash2,
  Link as LinkIcon,
  Navigation,
  AlertTriangle,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  Sliders,
  Maximize2
} from "lucide-react";
import mapboxgl from "mapbox-gl";
import * as turf from "@turf/turf";

// Set Mapbox access token
mapboxgl.accessToken =
  process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
  "pk.eyJ1IjoibWFwYm94bWFwcyIsImEiOiJjbHkwZ3o4bTkwM2syMmlzOGVhbXZyc3Z6In0.Y3g5dnR4bTkwM2syMmlzOGU";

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
    geojson?: string | null;
    findAGraveUrl?: string | null;
  };
  cemeteries: {
    id: string;
    name: string;
    plotMapUrl: string | null;
    gpsCoordinates: string | null;
  }[];
}

export default function MemorialForm({ id, initialData, cemeteries }: MemorialFormProps) {
  const [isPending, startSaving] = useTransition();

  const [selectedCemeteryId, setSelectedCemeteryId] = useState(initialData?.cemeteryId || "");
  const [type, setType] = useState(initialData?.type || "MEMORIAL");

  // Percentage Coordinates (for Static Map Image fallback)
  const [mapX, setMapX] = useState<number | null>(initialData?.mapX ?? null);
  const [mapY, setMapY] = useState<number | null>(initialData?.mapY ?? null);

  // GeoJSON Polygon String (for Satellite Map priority)
  const [geojson, setGeojson] = useState<string | null>(initialData?.geojson || null);

  const selectedCemetery = cemeteries.find((c) => c.id === selectedCemeteryId);
  const plotMapUrl = selectedCemetery?.plotMapUrl || null;
  const gpsCoordinates = selectedCemetery?.gpsCoordinates || null;

  // Embedded Mapbox States inside Form
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const cornerMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsWarning, setGpsWarning] = useState<boolean>(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [manualCaptureMode, setManualCaptureMode] = useState(false);

  // Parse Cemetery Coordinates
  let cemeteryLat = 39.4143;
  let cemeteryLng = -77.4105;
  let hasCemeteryGps = false;

  if (gpsCoordinates) {
    const parts = gpsCoordinates.split(",").map((p) => p.trim());
    if (parts.length === 2) {
      const parsedLat = parseFloat(parts[0]);
      const parsedLng = parseFloat(parts[1]);
      if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
        cemeteryLat = parsedLat;
        cemeteryLng = parsedLng;
        hasCemeteryGps = true;
      }
    }
  }

  // Load Mapbox GL CSS dynamically
  useEffect(() => {
    if (!document.getElementById("mapbox-css")) {
      const link = document.createElement("link");
      link.id = "mapbox-css";
      link.rel = "stylesheet";
      link.href = "https://api.mapbox.com/mapbox-gl-js/v3.1.2/mapbox-gl.css";
      document.head.appendChild(link);
    }
  }, []);

  // Initialize Mapbox inside Form when Cemetery is selected
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    try {
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/satellite-streets-v12",
        center: [cemeteryLng, cemeteryLat],
        zoom: hasCemeteryGps ? 19 : 14,
        maxZoom: 22,
        pitchWithRotate: false,
        dragRotate: false,
      });

      mapInstanceRef.current = map;

      map.on("load", () => {
        setIsMapLoaded(true);

        // Add active draft plot source
        map.addSource("form-draft-plot", {
          type: "geojson",
          data: geojson
            ? turf.featureCollection([JSON.parse(geojson)])
            : turf.featureCollection([]),
        });

        // Add fill layer
        map.addLayer({
          id: "form-draft-plot-fill",
          type: "fill",
          source: "form-draft-plot",
          paint: {
            "fill-color": "#00ffcc",
            "fill-opacity": 0.5,
            "fill-outline-color": "#ffffff",
          },
        });

        // Add outline layer
        map.addLayer({
          id: "form-draft-plot-outline",
          type: "line",
          source: "form-draft-plot",
          paint: {
            "line-color": "#00ffcc",
            "line-width": 2,
          },
        });

        // Recreate draggable markers if initial GeoJSON exists
        if (geojson) {
          try {
            const parsed = JSON.parse(geojson);
            recreateDraggableCorners(parsed);

            // Fit bounds to center of coordinates
            const center = turf.centerOfMass(parsed);
            map.jumpTo({
              center: [center.geometry.coordinates[0], center.geometry.coordinates[1]],
              zoom: 20
            });
          } catch (e) {
            console.error("Failed to parse initial geojson", e);
          }
        }
      });
    } catch (err) {
      console.error("Form mapbox loading error", err);
    }

    return () => {
      clearCornerMarkers();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [selectedCemeteryId]);

  // Click on map to drop plot manually if selected
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !manualCaptureMode) return;

    const handleFormManualClick = (e: mapboxgl.MapMouseEvent) => {
      const lng = e.lngLat.lng;
      const lat = e.lngLat.lat;

      const centerPoint = turf.point([lng, lat]);
      const widthKm = 0.0010668; // ~3.5 feet
      const lengthKm = 0.0024384; // ~8 feet

      const p1 = turf.destination(centerPoint, widthKm / 2, 270, { units: "kilometers" });
      const p2 = turf.destination(centerPoint, widthKm / 2, 90, { units: "kilometers" });
      const minLng = p1.geometry.coordinates[0];
      const maxLng = p2.geometry.coordinates[0];

      const p3 = turf.destination(centerPoint, lengthKm / 2, 180, { units: "kilometers" });
      const p4 = turf.destination(centerPoint, lengthKm / 2, 0, { units: "kilometers" });
      const minLat = p3.geometry.coordinates[1];
      const maxLat = p4.geometry.coordinates[1];

      const plotPolygon = turf.bboxPolygon([minLng, minLat, maxLng, maxLat]);
      plotPolygon.properties = {
        plot_id: `ManualForm-${Date.now()}`,
        status: "occupied",
        method: "Manual Click Form Placement",
      };

      const geojsonStr = JSON.stringify(plotPolygon);
      setGeojson(geojsonStr);
      updateFormDraftSource(plotPolygon);
      recreateDraggableCorners(plotPolygon);

      setManualCaptureMode(false);
    };

    map.on("click", handleFormManualClick);

    return () => {
      map.off("click", handleFormManualClick);
    };
  }, [manualCaptureMode]);

  // Form Submit Handler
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

    if (geojson) {
      formData.set("geojson", geojson);
    } else {
      formData.delete("geojson");
    }

    startSaving(() => {
      saveMemorialAction(id || null, formData).catch((error) => {
        alert(error instanceof Error ? error.message : "Error saving record.");
      });
    });
  };

  // Static Map Fallback click
  const handleStaticMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMapX(x);
    setMapY(y);
  };

  // Draggable Markers Helpers
  const clearCornerMarkers = () => {
    cornerMarkersRef.current.forEach((marker) => marker.remove());
    cornerMarkersRef.current = [];
  };

  const updateFormDraftSource = (polygon: any) => {
    const map = mapInstanceRef.current;
    if (!map || !map.getSource("form-draft-plot")) return;

    (map.getSource("form-draft-plot") as mapboxgl.GeoJSONSource).setData(
      polygon ? turf.featureCollection([polygon]) : turf.featureCollection([])
    );
  };

  const recreateDraggableCorners = (polygon: any) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    clearCornerMarkers();

    const coordinates = polygon.geometry.coordinates[0];
    for (let i = 0; i < 4; i++) {
      const coord = coordinates[i];

      const markerEl = document.createElement("div");
      markerEl.className =
        "w-5 h-5 bg-teal-400 hover:bg-teal-300 border-2 border-white rounded-full cursor-grab active:cursor-grabbing shadow-md flex items-center justify-center text-[10px] text-teal-950 font-bold select-none";
      markerEl.innerText = `${i + 1}`;

      const marker = new mapboxgl.Marker({
        element: markerEl,
        draggable: true,
      })
        .setLngLat([coord[0], coord[1]])
        .addTo(map);

      marker.on("drag", () => {
        const newLngLat = marker.getLngLat();
        updateFormPolygonVertex(i, newLngLat.lng, newLngLat.lat);
      });

      cornerMarkersRef.current.push(marker);
    }
  };

  const updateFormPolygonVertex = (index: number, lng: number, lat: number) => {
    setGeojson((prev: any) => {
      if (!prev) return prev;
      const parsed = JSON.parse(prev);
      const updatedCoords = [...parsed.geometry.coordinates[0]];
      updatedCoords[index] = [lng, lat];

      if (index === 0) {
        updatedCoords[4] = [lng, lat];
      }

      const updatedPolygon = {
        ...parsed,
        geometry: {
          ...parsed.geometry,
          coordinates: [updatedCoords],
        },
      };

      updateFormDraftSource(updatedPolygon);
      return JSON.stringify(updatedPolygon);
    });
  };

  // Nudge, Rotate, Scale Fine Alignment Helpers
  const handleFormNudge = (direction: "north" | "south" | "east" | "west", distanceMeters = 0.1) => {
    if (!geojson) return;

    const parsed = JSON.parse(geojson);
    let bearing = 0;
    if (direction === "north") bearing = 0;
    else if (direction === "east") bearing = 90;
    else if (direction === "south") bearing = 180;
    else if (direction === "west") bearing = 270;

    const updatedPolygon = turf.transformTranslate(parsed, distanceMeters, bearing, {
      units: "meters",
    });

    setGeojson(JSON.stringify(updatedPolygon));
    updateFormDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  const handleFormRotate = (angleDegrees = 5) => {
    if (!geojson) return;

    const parsed = JSON.parse(geojson);
    const center = turf.centerOfMass(parsed);
    const updatedPolygon = turf.transformRotate(parsed, angleDegrees, {
      pivot: center,
    });

    setGeojson(JSON.stringify(updatedPolygon));
    updateFormDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  const handleFormScale = (factor = 1.05) => {
    if (!geojson) return;

    const parsed = JSON.parse(geojson);
    const center = turf.centerOfMass(parsed);
    const updatedPolygon = turf.transformScale(parsed, factor, {
      origin: center,
    });

    setGeojson(JSON.stringify(updatedPolygon));
    updateFormDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  // PRIORITY 1: ON-SITE MOBILE GPS CAPTURE
  const handleFormGpsCapture = () => {
    setGpsStatus("Acquiring high-accuracy on-site GPS hardware coordinates...");
    setGpsAccuracy(null);
    setGpsWarning(false);

    if (!navigator.geolocation) {
      setGpsStatus("Error: Geolocation is not supported by your device browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lng = position.coords.longitude;
        const lat = position.coords.latitude;
        const accuracy = position.coords.accuracy;

        setGpsAccuracy(accuracy);
        setGpsStatus(`GPS Coordinates Locked! Accuracy: ±${accuracy.toFixed(1)} meters.`);

        // Build Turf 3.5ft x 8ft rectangular box polygon
        const centerPoint = turf.point([lng, lat]);
        const widthKm = 0.0010668;
        const lengthKm = 0.0024384;

        const p1 = turf.destination(centerPoint, widthKm / 2, 270, { units: "kilometers" });
        const p2 = turf.destination(centerPoint, widthKm / 2, 90, { units: "kilometers" });
        const minLng = p1.geometry.coordinates[0];
        const maxLng = p2.geometry.coordinates[0];

        const p3 = turf.destination(centerPoint, lengthKm / 2, 180, { units: "kilometers" });
        const p4 = turf.destination(centerPoint, lengthKm / 2, 0, { units: "kilometers" });
        const minLat = p3.geometry.coordinates[1];
        const maxLat = p4.geometry.coordinates[1];

        const plotPolygon = turf.bboxPolygon([minLng, minLat, maxLng, maxLat]);
        plotPolygon.properties = {
          plot_id: `GPSForm-${Date.now()}`,
          status: "occupied",
          method: "On-Site GPS Form Capture",
          accuracy_meters: accuracy,
        };

        const geojsonStr = JSON.stringify(plotPolygon);
        setGeojson(geojsonStr);
        updateFormDraftSource(plotPolygon);
        recreateDraggableCorners(plotPolygon);

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo({
            center: [lng, lat],
            zoom: 21,
          });
        }

        // Priority 3 Fallback Warning
        if (accuracy > 10) {
          setGpsWarning(true);
        }
      },
      (error) => {
        setGpsStatus(`GPS Capture Failed: ${error.message}. Please use Manual Plot placement.`);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleClearFormGps = () => {
    setGeojson(null);
    clearCornerMarkers();
    updateFormDraftSource(null);
    setGpsStatus("");
    setGpsAccuracy(null);
    setGpsWarning(false);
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
                setGeojson(null);
                clearCornerMarkers();
                setGpsStatus("");
                setGpsAccuracy(null);
                setGpsWarning(false);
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

          {/* PRIORITY MAPBOX HIGH-RESOLUTION SATELLITE PLOT CREATOR */}
          {gpsCoordinates && (
            <div className="col-span-2 border-t border-slate-200 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 flex items-center">
                    <Crosshair className="h-4 w-4 mr-1.5 text-blue-900" />
                    <span>Real-Time Satellite GPS Mapping (Priority)</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Map this grave directly using on-site mobile GPS, or manually click on the high-res satellite screen to drop a bounding box and align it.
                  </p>
                </div>
                {geojson && (
                  <button
                    type="button"
                    onClick={handleClearFormGps}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-red-600 hover:text-red-700 border border-slate-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear GPS Plot</span>
                  </button>
                )}
              </div>

              {/* Mobile Geolocation Trigger & Status info */}
              <div className="bg-slate-50 p-4 border border-slate-150 rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleFormGpsCapture}
                    className="bg-blue-900 hover:bg-blue-800 text-white rounded-lg py-2 px-4 text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    <Navigation className="h-3.5 w-3.5 fill-white" />
                    <span>📍 Map Plot At My Location (On-Site Mobile)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setManualCaptureMode(!manualCaptureMode)}
                    className={`rounded-lg py-2 px-4 text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                      manualCaptureMode
                        ? "bg-emerald-600 text-white animate-pulse"
                        : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>{manualCaptureMode ? "🖱️ Click On Map..." : "🖱️ Click-to-Draw"}</span>
                  </button>
                </div>

                {gpsStatus && (
                  <div className="text-[11px] font-mono font-medium text-slate-600 bg-white p-2 border border-slate-200 rounded leading-normal">
                    {gpsStatus}
                  </div>
                )}

                {gpsWarning && (
                  <div className="bg-amber-50 text-amber-900 border border-amber-150 rounded-lg p-3 text-xs font-medium flex items-start space-x-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>Accuracy Alert:</strong> GPS accuracy is low ({gpsAccuracy?.toFixed(1)}m). Drag the numbering handles (1, 2, 3, 4) on the map below, or use the nudge controls to center the plot perfectly.
                    </span>
                  </div>
                )}
              </div>

              {/* Mapbox Canvas */}
              <div className="relative border border-slate-300 rounded-xl overflow-hidden h-[300px]">
                <div ref={mapContainerRef} className="w-full h-full" />
                {!geojson && !manualCaptureMode && (
                  <div className="absolute inset-0 bg-slate-900/10 flex items-center justify-center">
                    <div className="bg-white/95 px-4 py-2.5 rounded-xl border border-slate-200 shadow-md text-xs font-semibold text-slate-800 flex items-center space-x-2">
                      <Crosshair className="h-4 w-4 text-blue-900" />
                      <span>Use Mobile GPS or Click-to-Draw above to place plot</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Nudge & Scale Alignment Controls */}
              {geojson && (
                <div className="bg-slate-50 p-4 border border-slate-150 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Fine Alignment Controls (3.5 × 8 FT Bounding Box)
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Nudge Arrows */}
                    <div className="grid grid-cols-3 gap-1">
                      <div />
                      <button
                        type="button"
                        onClick={() => handleFormNudge("north", 0.05)}
                        className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded flex items-center justify-center cursor-pointer"
                        title="Nudge North"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={() => handleFormNudge("west", 0.05)}
                        className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded flex items-center justify-center cursor-pointer"
                        title="Nudge West"
                      >
                        <ArrowLeftIcon className="h-3.5 w-3.5" />
                      </button>
                      <div className="bg-white border border-slate-200 rounded flex items-center justify-center text-[9px] font-mono font-bold text-slate-500 px-1">
                        Nudge
                      </div>
                      <button
                        type="button"
                        onClick={() => handleFormNudge("east", 0.05)}
                        className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded flex items-center justify-center cursor-pointer"
                        title="Nudge East"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={() => handleFormNudge("south", 0.05)}
                        className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded flex items-center justify-center cursor-pointer"
                        title="Nudge South"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <div />
                    </div>

                    {/* Rotate & Scale */}
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleFormRotate(-3)}
                          className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs font-bold flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5 rotate-180" />
                          <span>Rotate Left</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFormRotate(3)}
                          className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs font-bold flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          <span>Rotate Right</span>
                        </button>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleFormScale(0.97)}
                          className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs font-bold cursor-pointer"
                        >
                          Shrink Plot Size
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFormScale(1.03)}
                          className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs font-bold cursor-pointer"
                        >
                          Grow Plot Size
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FALLBACK STATIC PLOT MAP COORDINATE PICKER */}
          {plotMapUrl && (
            <div className="col-span-2 border-t border-slate-200 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 flex items-center">
                    <Crosshair className="h-4 w-4 mr-1.5 text-blue-900" />
                    <span>Blueprint Image Pinning (Fallback)</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    If satellite signals are weak, pin coordinates directly on the scanned blueprint/map paper upload below.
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
                onClick={handleStaticMapClick}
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
                      <span>Click map to place fallback blueprint pin</span>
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
                <span>Fallback Blueprint Coordinates:</span>
                {mapX !== null && mapY !== null ? (
                  <React.Fragment>
                    <span>X: <strong className="text-slate-900">{mapX.toFixed(2)}%</strong></span>
                    <span>Y: <strong className="text-slate-900">{mapY.toFixed(2)}%</strong></span>
                  </React.Fragment>
                ) : (
                  <span className="italic text-slate-400">No blueprint pin placed on map</span>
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
