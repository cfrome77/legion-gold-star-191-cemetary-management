import React from "react";
import { redirect } from "next/navigation";
import db from "@/lib/db";
import { validateSession } from "@/lib/auth";
import { Users, Shield, Trash2, UserPlus, AlertCircle } from "lucide-react";
import { createUserAction, deleteUserAction } from "@/app/actions/users";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const sessionUser = await validateSession();

  // Route Guard: Admin-Only page
  if (!sessionUser || sessionUser.role !== "ADMIN") {
    redirect("/admin");
  }

  // Fetch all users
  const users = await db.user.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          Users & Permissions
        </h1>
        <p className="text-sm text-slate-600">
          Manage system administrators, local cemetery editors, and adjust authorization permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Users list */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center space-x-2.5">
            <Users className="h-5 w-5 text-slate-500" />
            <h2 className="font-serif font-bold text-slate-900 text-lg">System Accounts</h2>
          </div>
          <div className="divide-y divide-slate-200">
            {users.map((u) => {
              const isSelf = u.id === sessionUser.id;
              return (
                <div key={u.id} className="p-5 hover:bg-slate-50/50 transition-colors flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-slate-900">{u.name}</span>
                      {isSelf && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">@{u.username}</p>
                    <span className="text-[10px] text-slate-400 block mt-1">
                      Account Created: {new Date(u.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span
                      className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === "ADMIN"
                          ? "bg-purple-50 text-purple-700 border border-purple-100"
                          : "bg-blue-50 text-blue-700 border border-blue-100"
                      }`}
                    >
                      <Shield className="h-3 w-3" />
                      <span>{u.role}</span>
                    </span>

                    {!isSelf ? (
                      <form
                        action={async () => {
                          "use server";
                          if (confirm(`Are you sure you want to delete ${u.name}'s account?`)) {
                            await deleteUserAction(u.id);
                          }
                        }}
                      >
                        <button
                          type="submit"
                          className="p-1.5 rounded-md hover:bg-red-50 text-red-600 hover:text-red-900 transition-colors cursor-pointer"
                          title="Delete Account"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    ) : (
                      <div className="w-8 h-8" /> // Spacer
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Add user form */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden h-fit">
          <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center space-x-2.5">
            <UserPlus className="h-5 w-5 text-slate-500" />
            <h2 className="font-serif font-bold text-slate-900 text-lg">Create System User</h2>
          </div>
          <form
            action={async (formData) => {
              "use server";
              try {
                await createUserAction(formData);
              } catch (err) {
                // Since this is a server action, alert won't work inside server code.
                // But in user action forms, throwing bubbles up. We can log or redirect or let it bubble.
                // For a simple UX, redirect with search query error.
                throw err;
              }
            }}
            className="p-5 space-y-4"
          >
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                placeholder="e.g. Sgt. John Miller"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>

            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Username (Login ID)
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                placeholder="e.g. jmiller"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Initial Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              />
            </div>

            {/* Role select */}
            <div>
              <label htmlFor="role" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                System Role
              </label>
              <select
                id="role"
                name="role"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-800"
              >
                <option value="EDITOR">EDITOR (Cemetery Administrator)</option>
                <option value="ADMIN">ADMIN (Legion Officer)</option>
              </select>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer flex items-center justify-center space-x-2"
              >
                <span>Add Account</span>
              </button>
            </div>

            <div className="flex items-start space-x-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                Editors can update cemetery detail screens and add memorial locations, but cannot manage other accounts.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
