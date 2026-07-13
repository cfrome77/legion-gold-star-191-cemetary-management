import React from "react";
import db from "@/lib/db";
import { Plus, Search, Edit2, Trash2, Award } from "lucide-react";
import { deleteMemorialAction } from "@/app/actions/cms";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

interface MemorialWhereInput {
  OR?: Array<{
    name?: { contains: string };
    description?: { contains: string };
    locationWithinCemetery?: { contains: string };
    historicalNotes?: { contains: string };
  }>;
}

export default async function MemorialsAdminPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const q = resolvedSearchParams.q || "";

  // Build filters with typed interface
  const whereClause: MemorialWhereInput = {};
  if (q) {
    whereClause.OR = [
      { name: { contains: q } },
      { description: { contains: q } },
      { locationWithinCemetery: { contains: q } },
      { historicalNotes: { contains: q } },
    ];
  }

  const memorials = await db.memorial.findMany({
    where: whereClause,
    orderBy: { name: "asc" },
    include: {
      cemetery: {
        select: { name: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
            Memorials & Special Locations
          </h1>
          <p className="text-sm text-slate-600">
            Manage monuments, plaques, and dedicated veterans&apos; sections within cemeteries.
          </p>
        </div>
        <div>
          <a
            href="/admin/memorials/new"
            className="inline-flex items-center space-x-2 bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Memorial</span>
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <form className="w-full md:w-96 relative" method="GET">
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search memorials, plaques, notes..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </form>
      </div>

      {/* Memorials List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {memorials.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Award className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900">No Memorials Found</h3>
            <p className="text-sm text-slate-600 mt-1 max-w-sm mx-auto">
              {q
                ? "No records match your search criteria. Try a different query."
                : "No memorial records exist yet. Click 'Add Memorial' above to create one."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Name / Title</th>
                  <th className="px-6 py-4">Cemetery</th>
                  <th className="px-6 py-4">Location Within</th>
                  <th className="px-6 py-4">Description snippet</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {memorials.map((mem) => (
                  <tr key={mem.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {mem.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {mem.cemetery.name}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {mem.locationWithinCemetery || "N/A"}
                    </td>
                    <td className="px-6 py-4 text-slate-500 truncate max-w-xs">
                      {mem.description || "N/A"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <a
                          href={`/admin/memorials/${mem.id}/edit`}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          title="Edit Details"
                        >
                          <Edit2 className="h-4 w-4" />
                        </a>
                        <form
                          action={async () => {
                            "use server";
                            if (confirm("Are you sure you want to delete this memorial?")) {
                              await deleteMemorialAction(mem.id);
                            }
                          }}
                        >
                          <button
                            type="submit"
                            className="p-1.5 rounded-md hover:bg-slate-100 text-red-600 hover:text-red-900 transition-colors cursor-pointer"
                            title="Delete Memorial"
                          >
                            <Trash2 className="h-4 w-4" />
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
