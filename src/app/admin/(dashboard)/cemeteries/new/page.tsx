import React from "react";
import CemeteryForm from "../CemeteryForm";

export const dynamic = "force-dynamic";

export default function NewCemeteryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 font-serif leading-none mb-2">
          New Cemetery
        </h1>
        <p className="text-sm text-slate-600">
          Enter the physical and historical details of the new cemetery location.
        </p>
      </div>

      <CemeteryForm />
    </div>
  );
}
