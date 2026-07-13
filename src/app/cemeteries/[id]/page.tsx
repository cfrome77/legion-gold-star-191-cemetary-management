import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import db from "@/lib/db";
import { MapPin, Award, Clock, Phone, ArrowLeft, Heart } from "lucide-react";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PublicCemeteryDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  const cemetery = await db.cemetery.findUnique({
    where: { id },
    include: {
      photos: {
        orderBy: { createdAt: "desc" },
      },
      memorials: {
        orderBy: { name: "asc" },
      },
    },
  });

  // Verify and only display if active
  if (!cemetery || cemetery.status !== "ACTIVE") {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Patriotic Banner */}
      <header className="bg-blue-950 text-white border-b-4 border-amber-500 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="inline-flex items-center space-x-2 text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="text-sm font-semibold">Back to Cemeteries</span>
            </Link>
          </div>
          <span className="text-xs text-amber-400 font-bold uppercase tracking-widest font-serif hidden sm:inline">
            American Legion Memorial Portal
          </span>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-12">
        {/* Cemetery Header */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 bg-blue-50 text-blue-900 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border border-blue-100">
              <MapPin className="h-3.5 w-3.5" />
              <span>Veterans Registry Location</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-serif text-slate-950 tracking-tight">
              {cemetery.name}
            </h2>
            <p className="text-sm text-slate-600 flex items-center">
              <MapPin className="h-4 w-4 mr-1.5 shrink-0 text-slate-400" />
              <span>{cemetery.address}</span>
            </p>
          </div>

          {cemetery.gpsCoordinates && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                cemetery.gpsCoordinates
              )}`}
              target="_blank"
              rel="noreferrer"
              className="w-full md:w-auto text-center inline-flex items-center justify-center space-x-2 bg-blue-900 hover:bg-blue-800 text-white px-5 py-3 rounded-xl text-sm font-semibold transition-all shadow-xs cursor-pointer"
            >
              <span>Get GPS Navigation</span>
            </a>
          )}
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Columns: Main Info (History, Photos, Memorials) */}
          <div className="lg:col-span-2 space-y-12">
            {/* Historical Details */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs space-y-4">
              <h3 className="text-xl font-bold font-serif text-slate-950 border-b border-slate-100 pb-3">
                Historical Overview
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {cemetery.description || "No historical overview has been provided for this cemetery yet."}
              </p>
            </section>

            {/* Photo Gallery */}
            {cemetery.photos.length > 0 && (
              <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs space-y-4">
                <h3 className="text-xl font-bold font-serif text-slate-950 border-b border-slate-100 pb-3">
                  Gallery & Memorial Photos
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {cemetery.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="aspect-video bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative shadow-xs group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.filename}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-slate-950/70 p-2 text-center text-xs text-white truncate">
                        {photo.filename}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Memorial Locations */}
            <section className="space-y-6">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-2xl font-bold font-serif text-slate-950 flex items-center">
                  <Award className="h-6 w-6 mr-2 text-amber-500" />
                  <span>Memorial Sections & Plaques ({cemetery.memorials.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Documented monuments and special areas commemorating service.
                </p>
              </div>

              {cemetery.memorials.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 shadow-xs">
                  <Award className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium">No memorials documented yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Check back later as our Legion officers update records.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {cemetery.memorials.map((mem) => (
                    <div
                      key={mem.id}
                      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-blue-200 transition-all space-y-4"
                    >
                      <div>
                        <h4 className="text-lg font-bold text-blue-950 font-serif">{mem.name}</h4>
                        <p className="text-xs text-slate-500 flex items-center mt-1">
                          <MapPin className="h-3.5 w-3.5 mr-1 text-slate-400" />
                          <span>Location context: <span className="font-semibold text-slate-700">{mem.locationWithinCemetery || "Main Grounds"}</span></span>
                        </p>
                      </div>

                      {mem.description && (
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl">
                          {mem.description}
                        </p>
                      )}

                      {mem.historicalNotes && (
                        <div className="text-xs text-slate-600 bg-amber-50 border border-amber-100 p-4 rounded-xl leading-relaxed">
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

          {/* Right Column: Sidebar (Operating Info, Contact, Location Map) */}
          <div className="space-y-6">
            {/* Quick Info Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 font-sans border-b border-slate-100 pb-3">
                Visiting Information
              </h4>

              {/* Operating Hours */}
              <div className="flex items-start space-x-3.5">
                <Clock className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block uppercase">Operating Hours</span>
                  <span className="text-sm font-medium text-slate-800">{cemetery.operatingHours || "Sunset to Sunrise"}</span>
                </div>
              </div>

              {/* Contact Info */}
              <div className="flex items-start space-x-3.5">
                <Phone className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block uppercase">Contact Details</span>
                  <span className="text-sm font-medium text-slate-800 whitespace-pre-line">{cemetery.contactInfo || "Local Post Headquarters"}</span>
                </div>
              </div>

              {/* GPS coordinates */}
              {cemetery.gpsCoordinates && (
                <div className="flex items-start space-x-3.5">
                  <MapPin className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block uppercase">GPS Coordinates</span>
                    <code className="text-xs font-mono text-slate-800 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">{cemetery.gpsCoordinates}</code>
                  </div>
                </div>
              )}
            </div>

            {/* Legion Post commitment card */}
            <div className="bg-gradient-to-br from-blue-900 to-blue-950 text-white rounded-2xl p-6 shadow-md border-b-4 border-amber-500 space-y-4">
              <Heart className="h-8 w-8 text-amber-500 fill-amber-500" />
              <h4 className="text-md font-bold font-serif leading-tight">Legion Maintenance Trust</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                This cemetery record is actively monitored and maintained by our American Legion post volunteers. We work to guarantee every service member is properly honored and remembered.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="text-xs uppercase tracking-wider font-semibold text-slate-300">
            American Legion Cemetery Preservation
          </p>
          <div className="pt-2 text-[10px] text-slate-600">
            &copy; {new Date().getFullYear()} American Legion organization. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
