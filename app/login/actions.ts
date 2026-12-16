"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export type LinkState = { ok: boolean; message: string } | null;

// Emails a one-time sign-in link. Creates the account on first use (role: resident).
export async function sendSignInLink(
  _previous: LinkState,
  formData: FormData,
): Promise<LinkState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const next = safeNext(String(formData.get("next") ?? ""));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Enter a valid email address." };
  }

  // The link must come back to the site the person is on: localhost, a preview, staging or live.
  const h = await headers();
  const origin =
    h.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("Sign-in link failed:", error.message);
    return {
      ok: false,
      message:
        error.status === 429
          ? "Too many sign-in emails. Wait a few minutes and try again."
          : "We couldn't send the email. Try again shortly.",
    };
  }
  return {
    ok: true,
    message: `Check ${email} for your sign-in link. Open it in this browser. It works once and expires in an hour.`,
  };
}

// Password sign-in, kept for admins.
export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) redirect("/login?error=1");
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
