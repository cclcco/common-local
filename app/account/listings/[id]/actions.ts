"use server";

import { revalidatePath } from "next/cache";
import { normalisePhone, PREMISE_TYPES } from "@/lib/import/listing-csv";
import { createClient } from "@/lib/supabase/server";

export type SaveState = { ok: boolean; message: string } | null;

const UUID = /^[0-9a-f-]{36}$/i;

// An owner updates the details of their own listing. RLS limits it to their listings;
// the database guard limits it to these fields.
export async function saveListing(
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const optional = (key: string, max: number) => get(key).slice(0, max) || null;

  const id = get("id");
  if (!UUID.test(id))
    return { ok: false, message: "Something went wrong. Reload the page." };

  const phone = optional("phone", 30);
  const email = optional("email", 200);
  const urls = {
    website: optional("website", 300),
    facebook_url: optional("facebook_url", 300),
    instagram_url: optional("instagram_url", 300),
  };
  const premise = get("premise_type");
  const description = get("description");

  if (phone) {
    const digits = normalisePhone(phone);
    if (digits.length < 6 || digits.length > 10) {
      return {
        ok: false,
        message: "That phone number doesn't look Australian. Check it.",
      };
    }
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "That email address doesn't look right." };
  }
  for (const [label, url] of [
    ["Website", urls.website],
    ["Facebook", urls.facebook_url],
    ["Instagram", urls.instagram_url],
  ] as const) {
    if (url && !/^https?:\/\/\S+$/i.test(url)) {
      return { ok: false, message: `${label} link must start with https://` };
    }
  }
  if (premise && !PREMISE_TYPES.includes(premise)) {
    return { ok: false, message: "Pick how customers find you from the list." };
  }
  if (description.length > 1000) {
    return {
      ok: false,
      message: "Keep the description under 1,000 characters.",
    };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId)
    return {
      ok: false,
      message: "You're signed out. Sign in again and retry.",
    };

  const { data, error } = await supabase
    .from("businesses")
    .update({
      description: description || null,
      phone,
      email,
      ...urls,
      address: optional("address", 200),
      hours: optional("hours", 200),
      premise_type: premise || null,
    })
    .eq("id", id)
    .eq("owner_id", userId)
    .select("slug, towns(slug)")
    .maybeSingle();

  if (error) {
    console.error("Listing save failed:", error.message);
    return { ok: false, message: "That didn't save. Try again in a minute." };
  }
  if (!data)
    return { ok: false, message: "You can only edit listings you own." };

  if (data.towns) revalidatePath(`/${data.towns.slug}/${data.slug}`);
  revalidatePath("/account");
  return {
    ok: true,
    message: "Saved. Your listing shows the new details now.",
  };
}
