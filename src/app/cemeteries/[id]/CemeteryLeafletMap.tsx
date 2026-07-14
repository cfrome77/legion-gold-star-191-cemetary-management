"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useEffect, useRef, useState } from "react";
import { Compass, ExternalLink, Map } from "lucide-react";

interface CemeteryLeafletMapProps {
  gpsCoordinates: string | null;
  cemeteryName: string;
}

export default function CemeteryLeafletMap({
  gpsCoordinates,
  cemeteryName,
}: CemeteryLeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  // Parse GPS coordinates
  let lat = 41.8781; // defaults
  let lng = -87.6298;
  let parsedCoords = false;

  if (gpsCoordinates) {
    const parts = gpsCoordinates.split(",").map((p) => p.trim());
    if (parts.length === 2) {
      const parsedLat = parseFloat(parts[0]);
      const parsedLng = parseFloat(parts[1]);
      if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
        lat = parsedLat;
        lng = parsedLng;
        parsedCoords = true;
      }
    }
  }

  // Pre-initialize states based on coordinate validity
  const [loading, setLoading] = useState(parsedCoords);
  const [error, setError] = useState<string | null>(
    parsedCoords ? null : "Invalid coordinates format."
  );

  useEffect(() => {
    if (!parsedCoords || !mapContainerRef.current) {
      return;
    }

    let isMounted = true;

    // Load Leaflet dynamically from CDN to bypass SSR problems
    const loadLeaflet = async () => {
      try {
        // 1. Add Leaflet CSS if not already present
        if (!document.getElementById("leaflet-css")) {
          const link = document.createElement("link");
          link.id = "leaflet-css";
          link.rel = "stylesheet";
          link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
          link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
          link.crossOrigin = "";
          document.head.appendChild(link);
        }

        // 2. Load Leaflet JS
        if (!(window as any).L) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
            script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
            script.crossOrigin = "";
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Failed to load Leaflet script."));
            document.body.appendChild(script);
          });
        }

        if (!isMounted) return;

        const L = (window as any).L;
        if (!L) {
          throw new Error("Leaflet failed to initialize.");
        }

        // Destroy any existing map instance on re-render
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        if (!mapContainerRef.current) return;

        // Initialize the Leaflet map
        const map = L.map(mapContainerRef.current, {
          center: [lat, lng],
          zoom: 16,
          zoomControl: true,
          attributionControl: true,
        });

        mapInstanceRef.current = map;

        // Load Esri World Imagery (High Resolution Satellite)
        const esriSatellite = L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            attribution:
              "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community",
            maxZoom: 19,
          }
        );
        esriSatellite.addTo(map);

        // Define a custom, beautiful Red/Gold marker icon so we don't have Leaflet's missing marker image path problems
        const customIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center h-10 w-10">
              <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-red-400 opacity-75"></span>
              <div class="relative h-6 w-6 rounded-full bg-red-600 border-2 border-white shadow-md flex items-center justify-center">
                <div class="h-2 w-2 rounded-full bg-amber-400"></div>
              </div>
            </div>
          `,
          className: "custom-leaflet-marker",
          iconSize: [40, 40],
          iconAnchor: [20, 20],
          popupAnchor: [0, -10],
        });

        // Add Marker for cemetery
        const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
        marker.bindPopup(`
          <div class="p-1 space-y-1 font-sans text-slate-900 min-w-[150px]">
            <h5 class="text-xs font-bold font-serif leading-tight m-0 text-blue-950">${cemeteryName}</h5>
            <p class="text-[10px] text-slate-500 m-0">National Veterans Site</p>
            <div class="pt-1.5 border-t border-slate-100 flex justify-between items-center">
              <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" class="text-[10px] font-bold text-blue-800 hover:underline inline-flex items-center">
                <span>Google Maps</span>
                <span class="ml-0.5 font-bold">&#8599;</span>
              </a>
            </div>
          </div>
        `).openPopup();

        if (isMounted) {
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        console.error("Leaflet loading error:", err);
        if (isMounted) {
          setError("Failed to load satellite imagery view.");
          setLoading(false);
        }
      }
    };

    loadLeaflet();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [lat, lng, parsedCoords, cemeteryName]);

  if (!gpsCoordinates) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center">
          <Compass className="h-4 w-4 mr-1.5 text-blue-900 animate-spin-slow" />
          <span>Live Satellite View</span>
        </h4>
        <span className="inline-flex items-center space-x-1 text-[9px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
          <Map className="h-2.5 w-2.5" />
          <span>Esri Hybrid Imagery</span>
        </span>
      </div>

      <div className="relative aspect-video sm:aspect-square w-full bg-slate-150 rounded-xl overflow-hidden border border-slate-200 shadow-2xs min-h-[220px]">
        {loading && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100 text-slate-400 space-y-2 z-30">
            <div className="h-6 w-6 border-2 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-[10px] font-medium animate-pulse">Streaming satellite feed...</span>
          </div>
        )}

        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-500 p-4 text-center space-y-1">
            <Compass className="h-8 w-8 text-slate-300" />
            <h5 className="text-xs font-bold text-slate-800">Satellite view unavailable</h5>
            <p className="text-[10px] text-slate-500 max-w-[200px]">{error}</p>
          </div>
        ) : (
          <div ref={mapContainerRef} className="w-full h-full z-10" />
        )}
      </div>

      <div className="flex justify-between items-center pt-1">
        <span className="text-[10px] text-slate-400 font-mono">
          Lat/Lng: {gpsCoordinates}
        </span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gpsCoordinates)}`}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] font-bold text-blue-900 hover:text-blue-800 flex items-center space-x-0.5"
        >
          <span>Open Full Maps</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
