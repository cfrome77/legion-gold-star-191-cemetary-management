/* eslint-disable */
"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import mapboxgl from "mapbox-gl";
import * as turf from "@turf/turf";
import {
  Compass,
  MapPin,
  Maximize2,
  Sliders,
  Grid,
  CheckCircle,
  AlertTriangle,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  Plus,
  X,
  Layers,
  Edit2,
  Trash2,
  Link as LinkIcon,
  HelpCircle,
  Save,
  Navigation
} from "lucide-react";
import { updateMemorialGeoJSONAction, saveCemeteryPerimeterAction } from "@/app/actions/cms";

// Set standard fallback public access token for Mapbox GL JS
mapboxgl.accessToken =
  process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
  "pk.eyJ1IjoibWFwYm94bWFwcyIsImEiOiJjbHkwZ3o4bTkwM2syMmlzOGVhbXZyc3Z6In0.Y3g5dnR4bTkwM2syMmlzOGU";

interface MemorialItem {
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

interface CemeteryMapboxEngineProps {
  cemeteryId: string;
  cemeteryName: string;
  gpsCoordinates: string | null;
  memorials: MemorialItem[];
  isAuthorized?: boolean;
}

export default function CemeteryMapboxEngine({
  cemeteryId,
  cemeteryName,
  gpsCoordinates,
  memorials,
  isAuthorized = false,
}: CemeteryMapboxEngineProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const cornerMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  // Parsing Coordinates
  let defaultLat = 39.4143;
  let defaultLng = -77.4105;
  let hasParsedCemeteryCoords = false;

  if (gpsCoordinates) {
    const parts = gpsCoordinates.split(",").map((p) => p.trim());
    if (parts.length === 2) {
      const parsedLat = parseFloat(parts[0]);
      const parsedLng = parseFloat(parts[1]);
      if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
        defaultLat = parsedLat;
        defaultLng = parsedLng;
        hasParsedCemeteryCoords = true;
      }
    }
  }

  // Active Map Modes & UI states
  const [currentMode, setCurrentMode] = useState<"VIEW" | "ADD_GPS" | "ADD_GRID" | "ADD_MANUAL">("VIEW");
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsWarning, setGpsWarning] = useState<boolean>(false);

  // Grid Controls
  const [gridRows, setGridRows] = useState<number>(5);
  const [gridCols, setGridCols] = useState<number>(10);

  // Selected/Active Draft Plot
  const [draftPlotGeoJSON, setDraftPlotGeoJSON] = useState<any | null>(null);
  const [selectedAssociateId, setSelectedAssociateId] = useState<string>("");
  const [isSavingDraft, startSavingDraft] = useTransition();

  // Active saved plot display
  const [selectedSavedPlot, setSelectedSavedPlot] = useState<MemorialItem | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Initialize Mapbox
  useEffect(() => {
    if (!isMounted || !mapContainerRef.current) return;

    // Load CSS dynamically
    if (!document.getElementById("mapbox-css")) {
      const link = document.createElement("link");
      link.id = "mapbox-css";
      link.rel = "stylesheet";
      link.href = "https://api.mapbox.com/mapbox-gl-js/v3.1.2/mapbox-gl.css";
      document.head.appendChild(link);
    }

    try {
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/satellite-streets-v12", // Satellite streets hybrid view
        center: [defaultLng, defaultLat],
        zoom: hasParsedCemeteryCoords ? 19 : 15,
        maxZoom: 22,
        pitchWithRotate: false,
        dragRotate: false, // Keep flat orthographic projection for plots
      });

      mapInstanceRef.current = map;

      map.on("load", () => {
        setLoading(false);

        // Add Source for existing plots
        const existingPlotsFeatures = memorials
          .filter((m) => m.geojson)
          .map((m) => {
            try {
              const feat = JSON.parse(m.geojson!);
              feat.properties = {
                ...feat.properties,
                id: m.id,
                name: m.name,
                type: m.type,
                militaryRank: m.militaryRank || "",
                militaryBranch: m.militaryBranch || "",
              };
              return feat;
            } catch (err) {
              console.error("Failed to parse geojson for", m.name, err);
              return null;
            }
          })
          .filter((f) => f !== null);

        map.addSource("existing-plots", {
          type: "geojson",
          data: turf.featureCollection(existingPlotsFeatures),
        });

        // Add Fill layer for plots
        map.addLayer({
          id: "existing-plots-fill",
          type: "fill",
          source: "existing-plots",
          paint: {
            "fill-color": [
              "case",
              ["==", ["get", "type"], "GRAVE"],
              "#9333ea", // Purple for graves
              "#f59e0b", // Amber for memorials
            ],
            "fill-opacity": 0.45,
          },
        });

        // Add Outline layer
        map.addLayer({
          id: "existing-plots-outline",
          type: "line",
          source: "existing-plots",
          paint: {
            "line-color": "#ffffff",
            "line-width": 1.5,
          },
        });

        // Add Highlight/Select layer
        map.addLayer({
          id: "existing-plots-highlight",
          type: "line",
          source: "existing-plots",
          paint: {
            "line-color": "#ff2a00",
            "line-width": 3,
          },
          filter: ["==", ["get", "id"], ""],
        });

        // Add Draft source & layers
        map.addSource("draft-plots", {
          type: "geojson",
          data: turf.featureCollection([]),
        });

        map.addLayer({
          id: "draft-plots-fill",
          type: "fill",
          source: "draft-plots",
          paint: {
            "fill-color": "#00ffcc",
            "fill-opacity": 0.5,
            "fill-outline-color": "#ffffff",
          },
        });

        map.addLayer({
          id: "draft-plots-outline",
          type: "line",
          source: "draft-plots",
          paint: {
            "line-color": "#00ffcc",
            "line-width": 2,
          },
        });

        // Map Click Interaction for plots
        map.on("click", "existing-plots-fill", (e) => {
          if (e.features && e.features[0] && e.features[0].properties) {
            const props = e.features[0].properties;
            const item = memorials.find((m) => m.id === props.id);
            if (item) {
              setSelectedSavedPlot(item);
              setDraftPlotGeoJSON(null);
              setSelectedAssociateId("");
              clearCornerMarkers();

              // Update highlight layer filter
              map.setFilter("existing-plots-highlight", ["==", ["get", "id"], item.id]);
            }
          }
        });

        // Map Click Interaction for Manual Mode
        map.on("click", (e) => {
          // If they click on empty space and we're in VIEW mode, clear selection
          const features = map.queryRenderedFeatures(e.point, {
            layers: ["existing-plots-fill"],
          });

          if (features.length === 0 && currentMode === "VIEW") {
            setSelectedSavedPlot(null);
            map.setFilter("existing-plots-highlight", ["==", ["get", "id"], ""]);
          }
        });
      });

      // Map Controls
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");
    } catch (err: any) {
      console.error("Mapbox loading error:", err);
      setMapError(err.message || "Failed to initialize Mapbox GL JS map.");
      setLoading(false);
    }

    return () => {
      clearCornerMarkers();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isMounted]);

  // Handle Manual Mode Click on map to place a plot
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || currentMode !== "ADD_MANUAL") return;

    const handleManualMapClick = (e: mapboxgl.MapMouseEvent) => {
      const lng = e.lngLat.lng;
      const lat = e.lngLat.lat;

      const centerPoint = turf.point([lng, lat]);
      const widthKm = 0.0010668; // ~3.5 feet
      const lengthKm = 0.0024384; // ~8 feet

      // Generate bounding box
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
        plot_id: `Manual-${Date.now()}`,
        status: "vacant",
        method: "Manual Click-to-Draw",
      };

      setDraftPlotGeoJSON(plotPolygon);
      updateDraftSource(plotPolygon);
      recreateDraggableCorners(plotPolygon);

      // Return to VIEW mode so we can edit coordinates and align
      setCurrentMode("VIEW");
    };

    map.on("click", handleManualMapClick);

    return () => {
      map.off("click", handleManualMapClick);
    };
  }, [currentMode]);

  // Update existing-plots when memorials list changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !map.isStyleLoaded() || !map.getSource("existing-plots")) return;

    const existingPlotsFeatures = memorials
      .filter((m) => m.geojson)
      .map((m) => {
        try {
          const feat = JSON.parse(m.geojson!);
          feat.properties = {
            ...feat.properties,
            id: m.id,
            name: m.name,
            type: m.type,
            militaryRank: m.militaryRank || "",
            militaryBranch: m.militaryBranch || "",
          };
          return feat;
        } catch (err) {
          console.error("Failed to parse geojson for", m.name, err);
          return null;
        }
      })
      .filter((f) => f !== null);

    (map.getSource("existing-plots") as mapboxgl.GeoJSONSource).setData(
      turf.featureCollection(existingPlotsFeatures)
    );
  }, [memorials]);

  // Helpers
  const clearCornerMarkers = () => {
    cornerMarkersRef.current.forEach((marker) => marker.remove());
    cornerMarkersRef.current = [];
  };

  const updateDraftSource = (geojson: any) => {
    const map = mapInstanceRef.current;
    if (!map || !map.getSource("draft-plots")) return;

    (map.getSource("draft-plots") as mapboxgl.GeoJSONSource).setData(
      geojson ? turf.featureCollection([geojson]) : turf.featureCollection([])
    );
  };

  // Draggable corners for active polygon
  const recreateDraggableCorners = (polygon: any) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    clearCornerMarkers();

    const coordinates = polygon.geometry.coordinates[0]; // array of [lng, lat]
    // 4 corners of the bbox (the 5th is a copy of the 1st)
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
        updatePolygonVertex(i, newLngLat.lng, newLngLat.lat);
      });

      cornerMarkersRef.current.push(marker);
    }
  };

  const updatePolygonVertex = (index: number, lng: number, lat: number) => {
    setDraftPlotGeoJSON((prev: any) => {
      if (!prev) return prev;
      const updatedCoords = [...prev.geometry.coordinates[0]];
      updatedCoords[index] = [lng, lat];

      // Keep closing coordinate aligned with index 0
      if (index === 0) {
        updatedCoords[4] = [lng, lat];
      }

      const updatedPolygon = {
        ...prev,
        geometry: {
          ...prev.geometry,
          coordinates: [updatedCoords],
        },
      };

      updateDraftSource(updatedPolygon);
      return updatedPolygon;
    });
  };

  // Nudge and Alignment actions using Turf.js
  const handleNudge = (direction: "north" | "south" | "east" | "west", distanceMeters = 0.1) => {
    if (!draftPlotGeoJSON) return;

    let bearing = 0;
    if (direction === "north") bearing = 0;
    else if (direction === "east") bearing = 90;
    else if (direction === "south") bearing = 180;
    else if (direction === "west") bearing = 270;

    const updatedPolygon = turf.transformTranslate(draftPlotGeoJSON, distanceMeters, bearing, {
      units: "meters",
    });

    setDraftPlotGeoJSON(updatedPolygon);
    updateDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  const handleRotate = (angleDegrees = 5) => {
    if (!draftPlotGeoJSON) return;

    // Use pivot center of polygon bounding box
    const center = turf.centerOfMass(draftPlotGeoJSON);
    const updatedPolygon = turf.transformRotate(draftPlotGeoJSON, angleDegrees, {
      pivot: center,
    });

    setDraftPlotGeoJSON(updatedPolygon);
    updateDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  const handleScale = (factor = 1.05) => {
    if (!draftPlotGeoJSON) return;

    const center = turf.centerOfMass(draftPlotGeoJSON);
    const updatedPolygon = turf.transformScale(draftPlotGeoJSON, factor, {
      origin: center,
    });

    setDraftPlotGeoJSON(updatedPolygon);
    updateDraftSource(updatedPolygon);
    recreateDraggableCorners(updatedPolygon);
  };

  // PRIORITY 1: LIVE GPS PLOT BOX CREATION
  const handleGpsCapture = () => {
    setGpsStatus("Accessing high-precision on-site GPS hardware...");
    setGpsAccuracy(null);
    setGpsWarning(false);
    setSelectedSavedPlot(null);

    if (!navigator.geolocation) {
      setGpsStatus("Error: High-precision geolocation is not supported by this browser/device.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lng = position.coords.longitude;
        const lat = position.coords.latitude;
        const accuracy = position.coords.accuracy;

        setGpsAccuracy(accuracy);
        setGpsStatus(`On-site GPS Locked! Accuracy: ±${accuracy.toFixed(1)} meters.`);

        // Standard 3.5 ft x 8 ft coordinates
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
          plot_id: `GPS-${Date.now()}`,
          status: "occupied",
          method: "Live GPS Capture",
          accuracy_meters: accuracy,
        };

        setDraftPlotGeoJSON(plotPolygon);
        updateDraftSource(plotPolygon);
        recreateDraggableCorners(plotPolygon);

        // Fly map directly to capture
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo({
            center: [lng, lat],
            zoom: 21,
          });
        }

        // Priority 3 Warning: If accuracy is > 10m, show warning to manually adjust corners
        if (accuracy > 10) {
          setGpsWarning(true);
        }
      },
      (error) => {
        setGpsStatus(`GPS Error: ${error.message}. Please use Fallback Click-to-Draw.`);
      },
      {
        enableHighAccuracy: true, // Force hardware GPS tracking
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // PRIORITY 2: BULK GRID GENERATOR
  const handleGenerateBulkGrid = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    setSelectedSavedPlot(null);
    clearCornerMarkers();

    const center = map.getCenter();
    // Build a matrix grid directly around the map viewport
    const demoBbox = [
      center.lng - 0.0003,
      center.lat - 0.0002,
      center.lng + 0.0003,
      center.lat + 0.0002,
    ];

    const xDist = demoBbox[2] - demoBbox[0];
    const yDist = demoBbox[3] - demoBbox[1];
    const xStep = xDist / gridCols;
    const yStep = yDist / gridRows;

    // Generate grid features as a multi-polygon or collection
    const gridPolygons: any[] = [];

    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const minLng = demoBbox[0] + c * xStep;
        const maxLng = minLng + xStep;
        const minLat = demoBbox[1] + r * yStep;
        const maxLat = minLat + yStep;

        const plotPolygon = turf.bboxPolygon([minLng, minLat, maxLng, maxLat]);
        plotPolygon.properties = {
          plot_id: `Grid-R${r + 1}-C${c + 1}-${Date.now()}`,
          status: "vacant",
          method: "Bulk Fallback Grid",
        };
        gridPolygons.push(plotPolygon);
      }
    }

    // Use the first polygon of the grid as the editable draft, or treat the grid collection as draft
    // For simplicity of editing, let's allow saving the full grid collection, or single polygon.
    // Let's set the first polygon of the grid as the active draft, or save them in bulk!
    // Since the database stores each Memorial as a single plot record, let's treat the bulk generator
    // as creating a MultiPolygon or we let them place a draft single grid cell, but a single polygon is easiest to link.
    // Alternatively, we can let them save the first grid polygon, or we can save the group!
    // Let's create a standard single draft polygon from the first grid item for instant linkage,
    // or let them bulk map.
    if (gridPolygons.length > 0) {
      setDraftPlotGeoJSON(gridPolygons[0]);
      updateDraftSource(gridPolygons[0]);
      recreateDraggableCorners(gridPolygons[0]);
    }
  };

  // Associate current draft plot with database record
  const handleSaveAssociation = () => {
    if (!draftPlotGeoJSON || !selectedAssociateId) return;

    const geojsonString = JSON.stringify(draftPlotGeoJSON);

    // Compute center coordinates for percentage-based maps backward compatibility
    const center = turf.centerOfMass(draftPlotGeoJSON);
    const lng = center.geometry.coordinates[0];
    const lat = center.geometry.coordinates[1];

    startSavingDraft(async () => {
      try {
        await updateMemorialGeoJSONAction(selectedAssociateId, geojsonString);
        setDraftPlotGeoJSON(null);
        setSelectedAssociateId("");
        clearCornerMarkers();
        updateDraftSource(null);
        alert("Record plot successfully saved to the database!");
      } catch (err: any) {
        alert(err.message || "Failed to associate plot.");
      }
    });
  };

  const handleClearDraft = () => {
    setDraftPlotGeoJSON(null);
    clearCornerMarkers();
    updateDraftSource(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-4 min-h-[550px]">
      {/* Sidebar Controls */}
      <div className="p-5 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 flex flex-col justify-between space-y-6">
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center">
              <Compass className="h-4 w-4 mr-1.5 text-blue-900 animate-spin-slow" />
              <span>Real-Time Mapping</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              Select or generate high-fidelity GPS plots on the satellite imagery.
            </p>
          </div>

          {/* Editor Controls (Admin-only) */}
          {isAuthorized ? (
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <span className="text-[10px] font-bold text-blue-900 uppercase tracking-widest block">
                Editor Workflows
              </span>

              {/* Priority 1: Mobile GPS */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 block">
                  Priority 1: On-Site Mobile GPS
                </span>
                <button
                  type="button"
                  onClick={handleGpsCapture}
                  className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-lg py-2.5 px-3 text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Navigation className="h-4 w-4 fill-white" />
                  <span>📍 Map Plot At My Location</span>
                </button>
                {gpsStatus && (
                  <p className="text-[10px] font-medium text-slate-500 font-mono bg-white p-1.5 rounded border border-slate-200 leading-normal">
                    {gpsStatus}
                  </p>
                )}
                {gpsWarning && (
                  <div className="bg-amber-50 text-amber-900 border border-amber-150 rounded-lg p-2.5 text-[10px] font-medium flex items-start space-x-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>Warning:</strong> GPS accuracy is low ({gpsAccuracy?.toFixed(1)}m). Use the draggable handles on-screen (1, 2, 3, 4) to snap boundaries precisely over the headstone image.
                    </span>
                  </div>
                )}
              </div>

              {/* Priority 2: Grid Generator */}
              <div className="space-y-2 pt-2 border-t border-slate-150">
                <span className="text-xs font-semibold text-slate-700 block">
                  Priority 2: Grid Fallback
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[10px] text-slate-500 font-semibold">
                    Rows
                    <input
                      type="number"
                      value={gridRows}
                      onChange={(e) => setGridRows(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full mt-0.5 p-1 px-2 border border-slate-300 rounded text-slate-900 text-xs bg-white"
                    />
                  </label>
                  <label className="text-[10px] text-slate-500 font-semibold">
                    Cols
                    <input
                      type="number"
                      value={gridCols}
                      onChange={(e) => setGridCols(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full mt-0.5 p-1 px-2 border border-slate-300 rounded text-slate-900 text-xs bg-white"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateBulkGrid}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white rounded-lg py-2 text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Grid className="h-3.5 w-3.5" />
                  <span>Generate Bulk Grid</span>
                </button>
              </div>

              {/* Priority 3: Manual Click-to-Draw */}
              <div className="space-y-2 pt-2 border-t border-slate-150">
                <span className="text-xs font-semibold text-slate-700 block">
                  Priority 3: Click-to-Draw
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMode("ADD_MANUAL");
                    setSelectedSavedPlot(null);
                    clearCornerMarkers();
                    updateDraftSource(null);
                    setDraftPlotGeoJSON(null);
                  }}
                  className={`w-full rounded-lg py-2 text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                    currentMode === "ADD_MANUAL"
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>
                    {currentMode === "ADD_MANUAL" ? "🖱️ Click On Satellite..." : "🖱️ Drop Manual Plot"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5 space-y-2">
              <span className="text-xs font-bold text-blue-900 block">General Public Access</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Log in as an authenticated Legion Officer or Cemetery Administrator to capture high-precision GPS coordinate boundaries, generate grids, or adjust plots.
              </p>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="text-[10px] text-slate-400 font-medium">
          Powered by Mapbox GL JS & Turf Geospatial Math Engine. All boundaries are processed as GeoJSON polygons.
        </div>
      </div>

      {/* Map view and layout */}
      <div className="lg:col-span-3 relative flex flex-col min-h-[400px]">
        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-slate-900/60 z-30 flex flex-col items-center justify-center text-white space-y-2.5">
            <div className="h-8 w-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs font-semibold tracking-wider">Loading High-Res Satellite Feed...</span>
          </div>
        )}

        {mapError && (
          <div className="absolute inset-0 bg-slate-100 z-30 flex flex-col items-center justify-center text-slate-700 p-6 text-center space-y-2">
            <AlertTriangle className="h-10 w-10 text-red-500" />
            <h4 className="text-sm font-bold text-slate-900">Map Interface Error</h4>
            <p className="text-xs text-slate-500 max-w-md leading-relaxed">{mapError}</p>
          </div>
        )}

        {/* Real Map Canvas */}
        <div ref={mapContainerRef} className="w-full h-full flex-1 min-h-[350px]" />

        {/* Draggable Active Plot Fine-Tuning Panel Overlay */}
        {draftPlotGeoJSON && (
          <div className="absolute top-4 left-4 right-4 sm:left-auto sm:right-4 bg-white/95 backdrop-blur-xs rounded-xl shadow-lg border border-slate-200 p-4 max-w-sm z-20 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <span className="text-[10px] font-bold text-teal-600 uppercase tracking-widest block">
                  Active Draft Plot
                </span>
                <h4 className="text-xs font-bold text-slate-900">
                  {draftPlotGeoJSON.properties?.method || "Custom Geometry"}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleClearDraft}
                className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Draggable notice */}
            <p className="text-[10px] text-teal-800 bg-teal-50/50 p-2 border border-teal-100 rounded-lg leading-normal flex items-start space-x-1">
              <Sliders className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
              <span>
                Drag the numbered handles (1, 2, 3, 4) on the map, or use the fine-tuning arrows below to perfectly align this plot with the satellite headstone.
              </span>
            </p>

            {/* Fine Alignment Controls */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                Fine Alignment Controls
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {/* Nudge Arrows */}
                <div className="grid grid-cols-3 gap-1">
                  <div />
                  <button
                    type="button"
                    onClick={() => handleNudge("north", 0.05)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md flex items-center justify-center cursor-pointer"
                    title="Nudge North"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => handleNudge("west", 0.05)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md flex items-center justify-center cursor-pointer"
                    title="Nudge West"
                  >
                    <ArrowLeftIcon className="h-3.5 w-3.5" />
                  </button>
                  <div className="bg-slate-100 rounded-md flex items-center justify-center text-[9px] font-mono font-bold text-slate-500">
                    Nudge
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNudge("east", 0.05)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md flex items-center justify-center cursor-pointer"
                    title="Nudge East"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => handleNudge("south", 0.05)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md flex items-center justify-center cursor-pointer"
                    title="Nudge South"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <div />
                </div>

                {/* Rotate & Scale */}
                <div className="flex-1 flex flex-col gap-1.5 justify-center">
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => handleRotate(-3)}
                      className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[10px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <RotateCw className="h-3 w-3 rotate-180" />
                      <span>Rotate L</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRotate(3)}
                      className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[10px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <RotateCw className="h-3 w-3" />
                      <span>Rotate R</span>
                    </button>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => handleScale(0.95)}
                      className="flex-1 py-1 px-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[9px] font-bold cursor-pointer"
                    >
                      Shrink Box
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScale(1.05)}
                      className="flex-1 py-1 px-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[9px] font-bold cursor-pointer"
                    >
                      Grow Box
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Associate & Create Options */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                Link to Database
              </span>
              <div className="space-y-2">
                <select
                  value={selectedAssociateId}
                  onChange={(e) => setSelectedAssociateId(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden"
                >
                  <option value="">-- Link to Unmapped Record --</option>
                  {memorials
                    .filter((m) => !m.geojson)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.type === "GRAVE" ? "Grave" : "Memorial"})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleSaveAssociation}
                  disabled={!selectedAssociateId || isSavingDraft}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2 text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isSavingDraft ? "Saving Plot..." : "Save Plot Coordinate Shape"}</span>
                </button>

                <div className="text-center">
                  <span className="text-[9px] text-slate-400 font-semibold block my-1">OR</span>
                  <a
                    href={`/admin/memorials/new?cemeteryId=${cemeteryId}&geojson=${encodeURIComponent(
                      JSON.stringify(draftPlotGeoJSON)
                    )}`}
                    className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-lg py-2 text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-center block"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Brand New Record Here</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Saved Plot Information Overlay */}
        {selectedSavedPlot && (
          <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-xs rounded-xl shadow-lg border border-slate-200 p-4 z-20 space-y-3 max-w-md animate-fadeIn">
            <div className="flex items-start justify-between">
              <div>
                <span
                  className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                    selectedSavedPlot.type === "GRAVE"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {selectedSavedPlot.type === "GRAVE" ? "Veteran Grave" : "Memorial / Monument"}
                </span>
                <h4 className="text-sm font-bold font-serif text-slate-950 mt-1 leading-tight">
                  {selectedSavedPlot.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSavedPlot(null);
                  if (mapInstanceRef.current) {
                    mapInstanceRef.current.setFilter("existing-plots-highlight", ["==", ["get", "id"], ""]);
                  }
                }}
                className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedSavedPlot.type === "GRAVE" && (
              <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-lg text-[11px] grid grid-cols-2 gap-2 leading-normal">
                {selectedSavedPlot.militaryRank && (
                  <div>
                    <span className="text-slate-400 block font-semibold">Rank</span>
                    <span className="font-bold text-slate-800">{selectedSavedPlot.militaryRank}</span>
                  </div>
                )}
                {selectedSavedPlot.militaryBranch && (
                  <div>
                    <span className="text-slate-400 block font-semibold">Branch</span>
                    <span className="font-bold text-slate-800">{selectedSavedPlot.militaryBranch}</span>
                  </div>
                )}
                {(selectedSavedPlot.birthDate || selectedSavedPlot.deathDate) && (
                  <div className="col-span-2">
                    <span className="text-slate-400 block font-semibold">Lifespan</span>
                    <span className="font-bold text-slate-800">
                      {selectedSavedPlot.birthDate ? new Date(selectedSavedPlot.birthDate).getFullYear() : "???"}
                      {" - "}
                      {selectedSavedPlot.deathDate ? new Date(selectedSavedPlot.deathDate).getFullYear() : "???"}
                    </span>
                  </div>
                )}
              </div>
            )}

            {selectedSavedPlot.description && (
              <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                {selectedSavedPlot.description}
              </p>
            )}

            <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
              {isAuthorized && (
                <a
                  href={`/admin/memorials/${selectedSavedPlot.id}/edit`}
                  className="flex-1 text-center bg-slate-800 hover:bg-slate-700 text-white rounded-lg py-2 text-xs font-semibold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit Record</span>
                </a>
              )}
              {selectedSavedPlot.findAGraveUrl && (
                <a
                  href={selectedSavedPlot.findAGraveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center bg-amber-500 hover:bg-amber-600 text-white rounded-lg py-2 text-xs font-semibold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span>Find a Grave</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
