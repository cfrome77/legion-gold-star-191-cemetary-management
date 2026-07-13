import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { validateSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import {
  LayoutDashboard,
  MapPin,
  Award,
  Users,
  LogOut,
  Menu,
  Shield,
  Home
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await validateSession();

  if (!user) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-slate-900 text-white shrink-0 flex flex-col border-r border-slate-800">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center font-serif text-sm font-bold">
              AL
            </div>
            <div>
              <h1 className="text-sm font-bold font-serif leading-none">American Legion</h1>
              <span className="text-xs text-slate-400">Cemetery CMS</span>
            </div>
          </div>
        </div>

        {/* User Info Card */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <p className="text-xs text-slate-400 leading-none mb-1">Signed in as</p>
          <p className="text-sm font-medium text-white truncate">{user.name}</p>
          <div className="mt-1 flex items-center space-x-1">
            <Shield className="h-3.5 w-3.5 text-blue-400" />
            <span className="text-xs text-slate-400 font-semibold">{user.role}</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-4 space-y-1">
          <Link
            href="/admin"
            className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/admin/cemeteries"
            className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <MapPin className="h-4 w-4" />
            <span>Cemeteries</span>
          </Link>

          <Link
            href="/admin/memorials"
            className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <Award className="h-4 w-4" />
            <span>Memorials / Locations</span>
          </Link>

          {user.role === "ADMIN" && (
            <Link
              href="/admin/users"
              className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Users className="h-4 w-4" />
              <span>Users & Permissions</span>
            </Link>
          )}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            className="flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            <span>View Public Site</span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-slate-200 h-16 shrink-0 flex items-center justify-between px-6 md:px-8">
          <div className="flex items-center md:hidden">
            {/* Small screen header icon */}
            <Menu className="h-6 w-6 text-slate-600" />
            <span className="ml-3 font-serif font-bold text-slate-900">AL Cemetery CMS</span>
          </div>
          <div className="hidden md:block">
            <span className="text-sm font-medium text-slate-500">
              American Legion Post Cemetery CMS Admin Portal
            </span>
          </div>
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              System Online
            </span>
          </div>
        </header>

        <div className="p-6 md:p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
