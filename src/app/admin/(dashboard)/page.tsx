import React from "react";
import db from "@/lib/db";
import {
  MapPin,
  Award,
  Users,
  Activity,
  History,
  ArrowUpRight,
  UserCheck
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  // Fetch metrics in parallel for optimization
  const [
    totalCemeteries,
    activeCemeteries,
    inactiveCemeteries,
    totalMemorials,
    totalGraves,
    totalUsers,
    recentCemeteries,
    recentMemorials,
  ] = await Promise.all([
    db.cemetery.count(),
    db.cemetery.count({ where: { status: "ACTIVE" } }),
    db.cemetery.count({ where: { status: "INACTIVE" } }),
    db.memorial.count({ where: { type: "MEMORIAL" } }),
    db.memorial.count({ where: { type: "GRAVE" } }),
    db.user.count(),
    db.cemetery.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    db.memorial.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: {
        cemetery: {
          select: { name: true },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-600">
          Monitor your cemeteries, memorials, individual graves, user logs, and historical entries.
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Cemeteries Stat Card */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
              Total Cemeteries
            </span>
            <span className="text-2xl font-bold text-slate-900 block leading-none">
              {totalCemeteries}
            </span>
            <span className="text-[11px] text-slate-500 block">
              {activeCemeteries} Act. / {inactiveCemeteries} Inact.
            </span>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-900 rounded-lg">
            <MapPin className="h-5 w-5" />
          </div>
        </div>

        {/* Memorials Stat Card */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
              Memorial Sites
            </span>
            <span className="text-2xl font-bold text-slate-900 block leading-none">
              {totalMemorials}
            </span>
            <span className="text-[11px] text-slate-500 block">
              Plaques & Monuments
            </span>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-900 rounded-lg">
            <Award className="h-5 w-5" />
          </div>
        </div>

        {/* Veteran Graves Stat Card */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
              Veteran Graves
            </span>
            <span className="text-2xl font-bold text-slate-900 block leading-none">
              {totalGraves}
            </span>
            <span className="text-[11px] text-slate-500 block">
              Documented Resting Sites
            </span>
          </div>
          <div className="p-2.5 bg-purple-50 text-purple-900 rounded-lg">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        {/* Users Stat Card */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
              System Accounts
            </span>
            <span className="text-2xl font-bold text-slate-900 block leading-none">
              {totalUsers}
            </span>
            <span className="text-[11px] text-slate-500 block">
              Officers & Editors
            </span>
          </div>
          <div className="p-2.5 bg-teal-50 text-teal-900 rounded-lg">
            <Users className="h-5 w-5" />
          </div>
        </div>

        {/* Operational Status Card */}
        <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
              CMS Status
            </span>
            <span className="text-xl font-bold text-emerald-600 block leading-none">
              Active
            </span>
            <span className="text-[11px] text-slate-500 block">
              Fully operational
            </span>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-900 rounded-lg">
            <Activity className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recently Modified Cemeteries */}
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2.5">
              <History className="h-5 w-5 text-slate-500" />
              <h2 className="font-serif font-bold text-slate-900 text-lg">
                Recently Modified Cemeteries
              </h2>
            </div>
            <a
              href="/admin/cemeteries"
              className="text-xs font-semibold text-blue-900 hover:text-blue-800 hover:underline flex items-center"
            >
              Manage all <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </a>
          </div>
          <div className="divide-y divide-slate-200">
            {recentCemeteries.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No cemeteries configured yet.
              </div>
            ) : (
              recentCemeteries.map((cem) => (
                <div key={cem.id} className="p-5 hover:bg-slate-50 transition-colors flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-sm text-slate-900">{cem.name}</h3>
                    <p className="text-xs text-slate-500 truncate max-w-sm mt-0.5">{cem.address}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                        cem.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : "bg-amber-50 text-amber-700 border border-amber-100"
                      }`}
                    >
                      {cem.status}
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-1">
                      Refreshed: {new Date(cem.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recently Modified Memorials / Graves */}
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2.5">
              <Award className="h-5 w-5 text-slate-500" />
              <h2 className="font-serif font-bold text-slate-900 text-lg">
                Recent Graves & Memorial Updates
              </h2>
            </div>
            <a
              href="/admin/memorials"
              className="text-xs font-semibold text-blue-900 hover:text-blue-800 hover:underline flex items-center"
            >
              Manage all <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </a>
          </div>
          <div className="divide-y divide-slate-200">
            {recentMemorials.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No graves or memorials configured yet.
              </div>
            ) : (
              recentMemorials.map((mem) => (
                <div key={mem.id} className="p-5 hover:bg-slate-50 transition-colors flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-medium text-sm text-slate-900">{mem.name}</h3>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${mem.type === "GRAVE" ? "bg-purple-100 text-purple-700" : "bg-amber-100 text-amber-700"}`}>
                        {mem.type === "GRAVE" ? "GRAVE" : "MEMORIAL"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Cemetery: <span className="font-medium text-slate-600">{mem.cemetery.name}</span>
                    </p>
                    <p className="text-xs text-slate-500 truncate max-w-sm mt-0.5">{mem.locationWithinCemetery}</p>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] text-slate-400">
                      Saved: {new Date(mem.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
