"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import db from "@/lib/db";
import { validateSession } from "@/lib/auth";

// Action to save (create or update) a cemetery
export async function saveCemeteryAction(
  id: string | null,
  formData: FormData
) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const name = formData.get("name")?.toString().trim() || "";
  const address = formData.get("address")?.toString().trim() || "";
  const gpsCoordinates = formData.get("gpsCoordinates")?.toString().trim() || "";
  const description = formData.get("description")?.toString().trim() || "";
  const contactInfo = formData.get("contactInfo")?.toString().trim() || "";
  const operatingHours = formData.get("operatingHours")?.toString().trim() || "";
  const status = formData.get("status")?.toString() || "ACTIVE";

  if (!name || !address) {
    throw new Error("Name and Address are required fields.");
  }

  if (id) {
    // Update
    await db.cemetery.update({
      where: { id },
      data: {
        name,
        address,
        gpsCoordinates,
        description,
        contactInfo,
        operatingHours,
        status,
      },
    });
  } else {
    // Create
    await db.cemetery.create({
      data: {
        name,
        address,
        gpsCoordinates,
        description,
        contactInfo,
        operatingHours,
        status,
      },
    });
  }

  revalidatePath("/admin/cemeteries");
  revalidatePath("/");
  redirect("/admin/cemeteries");
}

// Action to toggle status (Archive/Restore)
export async function toggleCemeteryStatusAction(id: string, currentStatus: string) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const newStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  await db.cemetery.update({
    where: { id },
    data: { status: newStatus },
  });

  revalidatePath("/admin/cemeteries");
  revalidatePath("/");
}

// Action to save a memorial
export async function saveMemorialAction(
  id: string | null,
  formData: FormData
) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const cemeteryId = formData.get("cemeteryId")?.toString() || "";
  const name = formData.get("name")?.toString().trim() || "";
  const locationWithinCemetery = formData.get("locationWithinCemetery")?.toString().trim() || "";
  const description = formData.get("description")?.toString().trim() || "";
  const historicalNotes = formData.get("historicalNotes")?.toString().trim() || "";

  if (!cemeteryId || !name) {
    throw new Error("Cemetery and Name are required fields.");
  }

  if (id) {
    await db.memorial.update({
      where: { id },
      data: {
        cemeteryId,
        name,
        locationWithinCemetery,
        description,
        historicalNotes,
      },
    });
  } else {
    await db.memorial.create({
      data: {
        cemeteryId,
        name,
        locationWithinCemetery,
        description,
        historicalNotes,
      },
    });
  }

  revalidatePath("/admin/memorials");
  revalidatePath("/");
  redirect("/admin/memorials");
}

// Action to delete a memorial
export async function deleteMemorialAction(id: string) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  await db.memorial.delete({
    where: { id },
  });

  revalidatePath("/admin/memorials");
  revalidatePath("/");
}
