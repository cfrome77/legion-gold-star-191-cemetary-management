"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { validateSession } from "@/lib/auth";

export async function createUserAction(formData: FormData) {
  const sessionUser = await validateSession();
  if (!sessionUser || sessionUser.role !== "ADMIN") {
    throw new Error("Unauthorized. Only administrators can manage users.");
  }

  const name = formData.get("name")?.toString().trim();
  const username = formData.get("username")?.toString().trim().toLowerCase();
  const password = formData.get("password")?.toString();
  const role = formData.get("role")?.toString();

  if (!name || !username || !password || !role) {
    throw new Error("All fields are required.");
  }

  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  // Check if username is taken
  const existingUser = await db.user.findUnique({
    where: { username },
  });

  if (existingUser) {
    throw new Error("Username is already taken.");
  }

  // Hash password and create user
  const passwordHash = await bcrypt.hash(password, 10);
  await db.user.create({
    data: {
      name,
      username,
      passwordHash,
      role,
    },
  });

  revalidatePath("/admin/users");
}

export async function deleteUserAction(targetUserId: string) {
  const sessionUser = await validateSession();
  if (!sessionUser || sessionUser.role !== "ADMIN") {
    throw new Error("Unauthorized. Only administrators can manage users.");
  }

  if (sessionUser.id === targetUserId) {
    throw new Error("You cannot delete your own account.");
  }

  await db.user.delete({
    where: { id: targetUserId },
  });

  revalidatePath("/admin/users");
}
