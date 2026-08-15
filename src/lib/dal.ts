import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, decrypt } from "@/lib/session";
import { prisma } from "@/lib/prisma";

/**
 * Reads the session cookie and returns the user id, or null when signed out.
 * Cached per render pass so repeated calls in one request hit the cookie once.
 */
export const getSessionUserId = cache(async (): Promise<string | null> => {
  const cookieStore = await cookies();
  const session = await decrypt(cookieStore.get(SESSION_COOKIE)?.value);
  return session?.userId ?? null;
});

/**
 * For pages and Server Actions: guarantees a signed-in user id or redirects.
 * Route Handlers should use getSessionUserId() and return a 401 instead.
 */
export async function requireUserId(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return userId;
}

/**
 * The signed-in user, or null. Confirms the row still exists so a session
 * pointing at a deleted user is treated as signed out.
 */
export const getCurrentUser = cache(async () => {
  const userId = await getSessionUserId();
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    // Never select passwordHash — this value reaches Server Components.
    select: { id: true, email: true },
  });
});
