import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import db from "./db";

// Use an interface for safety and type checking
export interface AuthenticatedUser {
  id: string;
  username: string;
  name: string;
  role: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<string> {
  const cookieStore = await cookies();
  const sessionToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

  // Save session to DB
  await db.session.create({
    data: {
      id: sessionToken,
      userId,
      expiresAt,
    },
  });

  // Set Cookie
  cookieStore.set("legion_session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });

  return sessionToken;
}

export async function validateSession(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("legion_session")?.value;

    if (!sessionToken) {
      return null;
    }

    const session = await db.session.findUnique({
      where: { id: sessionToken },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!session) {
      // Clean up orphaned cookie
      cookieStore.delete("legion_session");
      return null;
    }

    // Check expiry
    if (Date.now() > session.expiresAt.getTime()) {
      await db.session.delete({ where: { id: sessionToken } });
      cookieStore.delete("legion_session");
      return null;
    }

    // Optionally extend session lifetime if it expires in less than 3 days
    const threeDaysFromNow = Date.now() + 1000 * 60 * 60 * 24 * 3;
    if (session.expiresAt.getTime() < threeDaysFromNow) {
      const nextExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
      await db.session.update({
        where: { id: sessionToken },
        data: { expiresAt: nextExpiresAt },
      });
      cookieStore.set("legion_session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        expires: nextExpiresAt,
        path: "/",
      });
    }

    return session.user;
  } catch (error) {
    console.error("Session validation error:", error);
    return null;
  }
}

export async function destroySession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("legion_session")?.value;

    if (sessionToken) {
      await db.session.delete({
        where: { id: sessionToken },
      }).catch(() => {
        // Ignore errors if already deleted
      });
    }

    cookieStore.delete("legion_session");
  } catch (error) {
    console.error("Session destruction error:", error);
  }
}
