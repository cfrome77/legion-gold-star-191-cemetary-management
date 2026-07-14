"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeFile, mkdir, unlink } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import db from "@/lib/db";
import { validateSession } from "@/lib/auth";

// Helper to handle plot map file upload
async function handlePlotMapUpload(file: File): Promise<string> {
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true });
  }

  const ext = path.extname(file.name) || ".jpg";
  const filename = `plotmap-${crypto.randomUUID()}${ext}`;
  const filePath = path.join(uploadDir, filename);

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  await writeFile(filePath, buffer);

  return `/uploads/${filename}`;
}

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

  const plotMapFile = formData.get("plotMap") as File | null;
  const deletePlotMap = formData.get("deletePlotMap") === "true";

  if (!name || !address) {
    throw new Error("Name and Address are required fields.");
  }

  let plotMapUrl: string | undefined | null = undefined;

  // Handle deleting plot map
  if (deletePlotMap && id) {
    const existing = await db.cemetery.findUnique({
      where: { id },
      select: { plotMapUrl: true },
    });
    if (existing?.plotMapUrl) {
      const filePath = path.join(process.cwd(), "public", existing.plotMapUrl);
      if (existsSync(filePath)) {
        await unlink(filePath).catch((err) => {
          console.error("Failed to delete plot map from disk:", err);
        });
      }
    }
    plotMapUrl = null;
  }

  // Handle uploading new plot map
  if (plotMapFile && plotMapFile.size > 0) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(plotMapFile.type)) {
      throw new Error("Invalid file type for Plot Map. Only JPEG, PNG, WEBP, and GIF are allowed.");
    }
    plotMapUrl = await handlePlotMapUpload(plotMapFile);
  }

  if (id) {
    // Update
    const dataToUpdate: {
      name: string;
      address: string;
      gpsCoordinates: string;
      description: string;
      contactInfo: string;
      operatingHours: string;
      status: string;
      plotMapUrl?: string | null;
    } = {
      name,
      address,
      gpsCoordinates,
      description,
      contactInfo,
      operatingHours,
      status,
    };

    if (plotMapUrl !== undefined) {
      dataToUpdate.plotMapUrl = plotMapUrl;
    }

    await db.cemetery.update({
      where: { id },
      data: dataToUpdate,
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
        plotMapUrl: plotMapUrl || null,
      },
    });
  }

  revalidatePath("/admin/cemeteries");
  revalidatePath("/");
  if (id) {
    revalidatePath(`/cemeteries/${id}`);
    revalidatePath(`/admin/cemeteries/${id}/edit`);
  }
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
  revalidatePath(`/cemeteries/${id}`);
}

// Action to save a memorial or grave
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
  const type = formData.get("type")?.toString() || "MEMORIAL";

  // New fields
  const birthDate = formData.get("birthDate")?.toString().trim() || null;
  const deathDate = formData.get("deathDate")?.toString().trim() || null;
  const militaryBranch = formData.get("militaryBranch")?.toString().trim() || null;
  const militaryRank = formData.get("militaryRank")?.toString().trim() || null;
  const findAGraveUrl = formData.get("findAGraveUrl")?.toString().trim() || null;

  const rawMapX = formData.get("mapX")?.toString().trim();
  const rawMapY = formData.get("mapY")?.toString().trim();
  const mapX = rawMapX ? parseFloat(rawMapX) : null;
  const mapY = rawMapY ? parseFloat(rawMapY) : null;
  const geojson = formData.get("geojson")?.toString().trim() || null;

  if (!cemeteryId || !name) {
    throw new Error("Cemetery and Name are required fields.");
  }

  const data = {
    cemeteryId,
    name,
    locationWithinCemetery,
    description,
    historicalNotes,
    type,
    birthDate,
    deathDate,
    militaryBranch,
    militaryRank,
    mapX,
    mapY,
    geojson,
    findAGraveUrl,
  };

  if (id) {
    await db.memorial.update({
      where: { id },
      data,
    });
  } else {
    await db.memorial.create({
      data,
    });
  }

  revalidatePath("/admin/memorials");
  revalidatePath("/");
  revalidatePath(`/cemeteries/${cemeteryId}`);
  redirect("/admin/memorials");
}

// Action to update coordinates for an existing memorial or grave
export async function updateMemorialCoordinatesAction(
  id: string,
  mapX: number,
  mapY: number
) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const memorial = await db.memorial.findUnique({
    where: { id },
    select: { cemeteryId: true },
  });

  if (!memorial) {
    throw new Error("Record not found.");
  }

  await db.memorial.update({
    where: { id },
    data: {
      mapX,
      mapY,
    },
  });

  revalidatePath("/admin/memorials");
  revalidatePath("/");
  revalidatePath(`/cemeteries/${memorial.cemeteryId}`);
}

// Action to update GeoJSON and coordinates for a memorial or grave
export async function updateMemorialGeoJSONAction(
  id: string,
  geojson: string | null,
  mapX: number | null = null,
  mapY: number | null = null
) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const memorial = await db.memorial.findUnique({
    where: { id },
    select: { cemeteryId: true },
  });

  if (!memorial) {
    throw new Error("Record not found.");
  }

  await db.memorial.update({
    where: { id },
    data: {
      geojson,
      ...(mapX !== null ? { mapX } : {}),
      ...(mapY !== null ? { mapY } : {}),
    },
  });

  revalidatePath("/admin/memorials");
  revalidatePath("/");
  revalidatePath(`/cemeteries/${memorial.cemeteryId}`);
}

// Action to save cemetery perimeter GeoJSON
export async function saveCemeteryPerimeterAction(
  id: string,
  perimeterGeoJSON: string | null
) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  await db.cemetery.update({
    where: { id },
    data: {
      perimeterGeoJSON,
    },
  });

  revalidatePath("/admin/cemeteries");
  revalidatePath("/");
  revalidatePath(`/cemeteries/${id}`);
}

// Action to delete a memorial
export async function deleteMemorialAction(id: string) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const mem = await db.memorial.findUnique({
    where: { id },
    select: { cemeteryId: true },
  });

  await db.memorial.delete({
    where: { id },
  });

  revalidatePath("/admin/memorials");
  revalidatePath("/");
  if (mem) {
    revalidatePath(`/cemeteries/${mem.cemeteryId}`);
  }
}
