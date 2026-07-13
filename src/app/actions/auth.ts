"use server";

import { redirect } from "next/navigation";
import db from "@/lib/db";
import { verifyPassword, createSession, destroySession } from "@/lib/auth";

export interface FormState {
  error?: string;
  success?: boolean;
}

export async function loginAction(
  prevState: FormState | undefined,
  formData: FormData
): Promise<FormState> {
  const username = formData.get("username")?.toString().trim();
  const password = formData.get("password")?.toString();

  if (!username || !password) {
    return { error: "Please enter both username and password." };
  }

  try {
    const user = await db.user.findUnique({
      where: { username },
    });

    if (!user) {
      return { error: "Invalid username or password." };
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return { error: "Invalid username or password." };
    }

    // Create session and set cookie
    await createSession(user.id);
  } catch (error) {
    console.error("Login action error:", error);
    return { error: "An unexpected error occurred. Please try again." };
  }

  // Redirect to admin dashboard after successful session creation
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}
