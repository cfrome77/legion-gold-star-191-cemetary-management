import React from "react";
import Link from "next/link";
import db from "@/lib/db";
import { Search, MapPin, Award, Clock, ArrowRight, Shield, Heart } from "lucide-react";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

interface CemeteryWhereClause {
  status?: string;
  OR?: Array<{
    name?: { contains: string };
    address?: { contains: string };
    description?: { contains: string };
  }>;
}

export default async function PublicHomePage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const q = resolvedSearchParams.q || "";

  // Query only ACTIVE cemeteries for the public view
  const whereClause: CemeteryWhereClause = {
    status: "ACTIVE",
  };

  if (q) {
    whereClause.OR = [
      { name: { contains: q } },
      { address: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const cemeteries = await db.cemetery.findMany({
    where: whereClause,
    orderBy: { name: "asc" },
    include: {
      photos: {
        take: 1,
      },
      _count: {
        select: { memorials: true },
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Patriotic Banner / Top Navbar */}
      <header className="bg-blue-950 text-white border-b-4 border-amber-500 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-full bg-amber-500 text-blue-950 flex items-center justify-center font-serif font-extrabold text-lg shadow-sm">
              US
            </div>
            <div>
              <h1 className="text-lg font-bold font-serif leading-none tracking-wide uppercase">
                American Legion
              </h1>
              <span className="text-[11px] text-slate-300 font-medium tracking-wider uppercase">
                Veterans Cemetery Memorial Portal
              </span>
            </div>
          </div>
          <nav className="flex items-center space-x-6 text-sm font-semibold">
            <Link href="/" className="hover:text-amber-400 transition-colors">
              Home
            </Link>
            <Link href="/about" className="hover:text-amber-400 transition-colors">
              Our Mission
            </Link>
            <Link
              href="/admin"
              className="bg-amber-500 text-blue-950 px-4 py-2 rounded-lg hover:bg-amber-400 transition-all font-bold shadow-xs cursor-pointer"
            >
              CMS Portal
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-blue-900 text-white py-16 sm:py-24 px-4 overflow-hidden border-b border-blue-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-800/50 via-blue-950 to-blue-950 z-0" />
        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center space-x-2 bg-blue-800/80 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider text-amber-400 border border-blue-700">
            <Shield className="h-3.5 w-3.5" />
            <span>Honoring Our Fallen Heroes</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-extrabold font-serif tracking-tight leading-tight">
            Veterans&apos; Cemetery & Memorial Registry
          </h2>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Maintained and documented by our local American Legion members. Search and locate veteran gravesites, historical plaques, and eternal memorials across our county.
          </p>

          {/* Large Hero Search Box */}
          <form className="max-w-xl mx-auto relative mt-8" method="GET">
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Search cemeteries by name, address, or historical details..."
              className="w-full pl-12 pr-28 py-3.5 bg-white text-slate-900 placeholder-slate-400 rounded-xl border-2 border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-sm shadow-lg font-medium"
            />
            <Search className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
            <button
              type="submit"
              className="absolute right-2 top-2 bg-blue-900 hover:bg-blue-800 text-white px-5 py-2 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1">
        <div className="space-y-8">
          {/* Section Header */}
          <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold font-serif text-slate-900">
                {q ? `Search Results for "${q}"` : "Our Maintained Cemeteries"}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Explore dedicated final resting places and active veteran memorials.
              </p>
            </div>
            <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
              {cemeteries.length} Locations Found
            </span>
          </div>

          {/* Cemetery Cards Grid */}
          {cemeteries.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl p-8 max-w-md mx-auto">
              <MapPin className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h4 className="text-lg font-bold text-slate-900">No Cemeteries Found</h4>
              <p className="text-sm text-slate-600 mt-1">
                We couldn&apos;t find any locations matching your search. Please try a different query or browse all cemeteries.
              </p>
              <Link
                href="/"
                className="mt-4 inline-block text-sm font-bold text-blue-900 hover:text-blue-800 hover:underline"
              >
                Clear Search
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {cemeteries.map((cem) => {
                const coverPhoto = cem.photos[0]?.url || null;
                return (
                  <div
                    key={cem.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden group"
                  >
                    {/* Cover image */}
                    <div className="aspect-video bg-slate-100 relative overflow-hidden">
                      {coverPhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverPhoto}
                          alt={cem.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4">
                          <MapPin className="h-10 w-10 text-slate-300 mb-2" />
                          <span className="text-xs font-semibold">No Image Uploaded</span>
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <h4 className="text-lg font-bold font-serif text-slate-900 group-hover:text-blue-900 transition-colors">
                          {cem.name}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center">
                          <MapPin className="h-3.5 w-3.5 mr-1 shrink-0 text-slate-400" />
                          <span className="truncate">{cem.address}</span>
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed pt-1">
                          {cem.description || "No historical overview provided yet."}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center">
                          <Clock className="h-3.5 w-3.5 mr-1 text-slate-400" />
                          {cem.operatingHours || "Sunset"}
                        </span>
                        <span className="flex items-center font-semibold text-blue-900">
                          <Award className="h-3.5 w-3.5 mr-1 text-amber-500" />
                          {cem._count.memorials} Memorials
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <Link
                      href={`/cemeteries/${cem.id}`}
                      className="bg-slate-50 hover:bg-blue-50 border-t border-slate-100 py-3.5 text-center text-xs font-bold text-blue-900 hover:text-blue-800 transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <span>Explore Cemetery Details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <Heart className="h-4 w-4 text-red-500 fill-red-500" />
            <span className="text-sm font-semibold text-slate-300 uppercase font-serif tracking-wider">
              American Legion Post Cemetery CMS
            </span>
          </div>
          <p className="text-xs max-w-md mx-auto leading-relaxed">
            Dedicated to the service of veterans, families, and local history preservation. Built with gratitude and respect.
          </p>
          <div className="pt-4 text-[10px] text-slate-600">
            &copy; {new Date().getFullYear()} American Legion organization. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
