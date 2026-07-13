import React from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Heart, Award, Eye } from "lucide-react";

export default function AboutPage() {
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
              <span className="text-sm font-semibold">Back to Home</span>
            </Link>
          </div>
          <span className="text-xs text-amber-400 font-bold uppercase tracking-widest font-serif hidden sm:inline">
            American Legion Memorial Portal
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 space-y-12">
        {/* Intro */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center space-x-2 bg-blue-50 text-blue-900 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-blue-100">
            <Shield className="h-4 w-4" />
            <span>Our Noble Cause</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold font-serif text-slate-950 tracking-tight leading-tight">
            About Our Cemetery Program
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            The local American Legion Cemetery CMS is designed to record, maintain, and share information regarding local veterans&apos; final resting places.
          </p>
        </div>

        {/* Detailed Description */}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-xs space-y-6 text-slate-700 text-sm sm:text-base leading-relaxed">
          <h3 className="text-xl font-bold font-serif text-slate-950 border-b border-slate-100 pb-3">
            Our Mission & Commitment
          </h3>
          <p>
            For over a century, the American Legion has dedicated itself to advocating for veterans, promoting patriotism, and ensuring that those who put on the uniform of the United States of America are never forgotten.
          </p>
          <p>
            Our local post oversees and supports several historical veterans&apos; cemetery locations across the county. Many of these sites date back to the early 20th century, containing graves of soldiers from the Civil War, World War I, World War II, Korea, and Vietnam.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
              <Heart className="h-6 w-6 text-red-500 fill-red-100" />
              <h4 className="font-bold text-sm text-slate-900 font-serif">Community Led</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                We organize routine post maintenance sweeps, gravestone cleaning, and American flag placements on Memorial Day and Veterans Day.
              </p>
            </div>

            <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
              <Award className="h-6 w-6 text-amber-500 fill-amber-100" />
              <h4 className="font-bold text-sm text-slate-900 font-serif">Historical Preservation</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                By documenting specific memorials, plaques, and eternal flames within our cemeteries, we preserve the legacy of brave citizens for future generations.
              </p>
            </div>

            <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
              <Eye className="h-6 w-6 text-blue-900" />
              <h4 className="font-bold text-sm text-slate-900 font-serif">Public Visibility</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Non-technical administrators can upload fresh photos, update hours, and correct coordinate details without needing developer assistance.
              </p>
            </div>
          </div>
        </div>

        {/* Call to action */}
        <div className="bg-gradient-to-br from-blue-900 to-blue-950 text-white rounded-2xl p-8 border-b-4 border-amber-500 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h4 className="text-lg font-bold font-serif">Want to Support or Volunteer?</h4>
            <p className="text-xs text-slate-300 max-w-xl">
              Our American Legion Post holds cemetery maintenance sweeps on the third Saturday of every month. Reach out to the post commander to sign up or donate.
            </p>
          </div>
          <Link
            href="/"
            className="bg-amber-500 hover:bg-amber-400 text-blue-950 px-6 py-3 rounded-xl text-sm font-bold shadow-xs whitespace-nowrap transition-colors"
          >
            Explore Cemeteries
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-300">
            American Legion Cemetery Preservation Team
          </p>
          <div className="pt-2 text-[10px] text-slate-600">
            &copy; {new Date().getFullYear()} American Legion organization. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
