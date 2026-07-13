"use client";

import React, { useActionState, startTransition } from "react";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { Lock, User as UserIcon, ShieldAlert } from "lucide-react";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, {
    error: "",
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-slate-100">
        <div>
          {/* Logo / Icon */}
          <div className="mx-auto h-12 w-12 rounded-full bg-blue-900 flex items-center justify-center text-white font-serif font-bold text-xl">
            AL
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900 font-serif">
            American Legion
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Cemetery CMS Portal
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {state?.error && (
            <div className="rounded-md bg-red-50 p-4 border border-red-200">
              <div className="flex">
                <div className="shrink-0">
                  <ShieldAlert className="h-5 w-5 text-red-600" aria-hidden="true" />
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Login Failed
                  </h3>
                  <div className="mt-1 text-xs text-red-700">
                    {state.error}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-md shadow-xs space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  className="appearance-none rounded-md relative block w-full pl-10 pr-3 py-2 border border-slate-300 placeholder-slate-400 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800 focus:border-blue-800 focus:z-10 sm:text-sm"
                  placeholder="Enter your username"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="appearance-none rounded-md relative block w-full pl-10 pr-3 py-2 border border-slate-300 placeholder-slate-400 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-800 focus:border-blue-800 focus:z-10 sm:text-sm"
                  placeholder="Enter your password"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isPending}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-900 hover:bg-blue-800 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending ? "Signing in..." : "Sign In"}
            </button>
          </div>
        </form>

        <div className="mt-4 text-center">
          <Link href="/" className="text-sm font-medium text-blue-900 hover:text-blue-800 hover:underline">
            ← Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
