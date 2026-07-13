import React from "react";
import db from "@/lib/db";
import { Plus, Search, MapPin, Eye, Edit2, Archive, CheckCircle } from "lucide-react";
import { toggleCemeteryStatusAction } from "@/app/actions/cms";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
  }>;
}

interface CemeteryWhereInput {
  status?: string;
  OR?: Array<{
    name?: { contains: string };
    address?: { contains: string };
    description?: { contains: string };
  }>;
}

export default async function CemeteriesAdminPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const q = resolvedSearchParams.q || "";
  const statusFilter = resolvedSearchParams.status || "ALL";

  // Build the database query filters with typed interface
  const whereClause: CemeteryWhereInput = {};

  if (q) {
    whereClause.OR = [
      { name: { contains: q } },
      { address: { contains: q } },
      { description: { contains: q } },
    ];
  }

  if (statusFilter !== "ALL") {
    whereClause.status = statusFilter;
  }

  // Fetch from database
  const cemeteries = await db.cemetery.findMany({
    where: whereClause,
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { memorials: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
            Cemeteries
          </h1>
          <p className="text-sm text-slate-600">
            Create, update, archive and manage veteran cemetery records.
          </p>
        </div>
        <div>
          <a
            href="/admin/cemeteries/new"
            className="inline-flex items-center space-x-2 bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Cemetery</span>
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <form className="w-full md:w-96 relative" method="GET">
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search by name, address, or info..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          {statusFilter !== "ALL" && (
            <input type="hidden" name="status" value={statusFilter} />
          )}
        </form>

        <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
            Status:
          </span>
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => {
            const isActive = statusFilter === status;
            return (
              <a
                key={status}
                href={`?status=${status}${q ? `&q=${q}` : ""}`}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-blue-50 border-blue-200 text-blue-900"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {status}
              </a>
            );
          })}
        </div>
      </div>

      {/* Cemeteries List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {cemeteries.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <MapPin className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900">No Cemeteries Found</h3>
            <p className="text-sm text-slate-600 mt-1 max-w-sm mx-auto">
              {q
                ? "No records match your search criteria. Try a different query."
                : "No cemetery records exist yet. Click 'Add Cemetery' above to create one."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Name & Address</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Operating Hours</th>
                  <th className="px-6 py-4">Memorials</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {cemeteries.map((cem) => (
                  <tr key={cem.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{cem.name}</div>
                      <div className="text-xs text-slate-500 mt-1">{cem.address}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          cem.status === "ACTIVE"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-amber-50 border-amber-200 text-amber-800"
                        }`}
                      >
                        {cem.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{cem.operatingHours || "N/A"}</td>
                    <td className="px-6 py-4 font-medium text-slate-700">
                      {cem._count.memorials} sections
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <a
                          href={`/cemeteries/${cem.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          title="View Public Page"
                        >
                          <Eye className="h-4 w-4" />
                        </a>
                        <a
                          href={`/admin/cemeteries/${cem.id}/edit`}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          title="Edit Details"
                        >
                          <Edit2 className="h-4 w-4" />
                        </a>
                        <form
                          action={async () => {
                            "use server";
                            await toggleCemeteryStatusAction(cem.id, cem.status);
                          }}
                        >
                          <button
                            type="submit"
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                            title={cem.status === "ACTIVE" ? "Archive Cemetery" : "Restore Cemetery"}
                          >
                            {cem.status === "ACTIVE" ? (
                              <Archive className="h-4 w-4 text-amber-600" />
                            ) : (
                              <CheckCircle className="h-4 w-4 text-emerald-600" />
                            )}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
