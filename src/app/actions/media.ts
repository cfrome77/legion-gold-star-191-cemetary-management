"use server";

import { revalidatePath } from "next/cache";
import { writeFile, mkdir, unlink } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import db from "@/lib/db";
import { validateSession } from "@/lib/auth";

export async function uploadPhotoAction(formData: FormData) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  const file = formData.get("file") as File | null;
  const cemeteryId = formData.get("cemeteryId")?.toString() || null;
  const memorialId = formData.get("memorialId")?.toString() || null;

  if (!file || file.size === 0) {
    throw new Error("No file uploaded.");
  }

  // Validate file type
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Invalid file type. Only JPEG, PNG, WEBP, and GIF are allowed.");
  }

  try {
    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Generate unique name
    const ext = path.extname(file.name) || ".jpg";
    const filename = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(uploadDir, filename);

    // Read file and write to disk
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(filePath, buffer);

    const fileUrl = `/uploads/${filename}`;

    // Save to database
    await db.photo.create({
      data: {
        url: fileUrl,
        filename: file.name,
        cemeteryId: cemeteryId || undefined,
        memorialId: memorialId || undefined,
      },
    });

    // Revalidate paths
    if (cemeteryId) {
      revalidatePath(`/admin/cemeteries/${cemeteryId}/edit`);
      revalidatePath(`/cemeteries/${cemeteryId}`);
    }
    if (memorialId) {
      revalidatePath(`/admin/memorials/${memorialId}/edit`);
    }
    revalidatePath("/admin/cemeteries");
    revalidatePath("/");
  } catch (error) {
    console.error("Photo upload error:", error);
    throw new Error("Failed to save the uploaded image.");
  }
}

export async function deletePhotoAction(photoId: string) {
  const sessionUser = await validateSession();
  if (!sessionUser) {
    throw new Error("Unauthorized");
  }

  try {
    const photo = await db.photo.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new Error("Photo not found.");
    }

    // Try deleting from disk
    const filePath = path.join(process.cwd(), "public", photo.url);
    if (existsSync(filePath)) {
      await unlink(filePath).catch((err) => {
        console.error("Failed to delete file from disk:", err);
      });
    }

    // Delete database record
    await db.photo.delete({
      where: { id: photoId },
    });

    // Revalidate paths
    if (photo.cemeteryId) {
      revalidatePath(`/admin/cemeteries/${photo.cemeteryId}/edit`);
      revalidatePath(`/cemeteries/${photo.cemeteryId}`);
    }
    if (photo.memorialId) {
      revalidatePath(`/admin/memorials/${photo.memorialId}/edit`);
    }
    revalidatePath("/admin/cemeteries");
    revalidatePath("/");
  } catch (error) {
    console.error("Photo delete error:", error);
    throw new Error("Failed to delete the image.");
  }
}
