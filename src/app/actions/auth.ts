"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, deleteSession } from "@/lib/session";
import { logger } from "@/lib/logger";

export type AuthFormState = { error: string } | undefined;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function signup(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);

  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  const passwordHash = await hashPassword(password);

  let userId: string;
  try {
    userId = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email }, select: { id: true } });
      if (existing) throw new Error("EMAIL_TAKEN");

      const user = await tx.user.create({
        data: { email, passwordHash },
        select: { id: true },
      });

      // Bank connections made before this app had accounts have no owner. The
      // very first account to sign up adopts them; later signups never can.
      const userCount = await tx.user.count();
      if (userCount === 1) {
        const claimed = await tx.plaidItem.updateMany({
          where: { userId: null },
          data: { userId: user.id },
        });
        if (claimed.count > 0) {
          logger.info("auth.signup claimed pre-auth plaid items", {
            user_id: user.id,
            items: claimed.count,
          });
        }
      }

      return user.id;
    });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_TAKEN") {
      return { error: "An account with that email already exists." };
    }
    logger.error("auth.signup failed", { message: err instanceof Error ? err.message : String(err) });
    return { error: "Could not create your account. Please try again." };
  }

  await createSession(userId);
  redirect("/");
}

export async function login(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });

  // Same message either way so this can't be used to discover which emails exist.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
