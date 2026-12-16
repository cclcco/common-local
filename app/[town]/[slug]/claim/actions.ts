"use server";

import { revalidatePath } from "next/cache";
import { isValidAbn } from "@/lib/import/listing-csv";
import { createClient } from "@/lib/supabase/server";

export type ClaimState = { ok: boolean; message: string } | null;

const ROLES = ["owner", "manager", "authorised"];
const UUID = /^[0-9a-f-]{36}$/i;

// A signed-in person asks to manage a community listing. An admin checks it in /admin/claims.
export async function submitClaim(
  _previous: ClaimState,
  formData: FormData,
): Promise<ClaimState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();

  const businessId = get("business_id");
  const contactName = get("contact_name").slice(0, 100);
  const contactPhone = get("contact_phone").slice(0, 30);
  const role = get("role");
  const abnText = get("abn").replace(/\s/g, "");
  const tierText = get("requested_tier");
  const evidence = get("evidence").slice(0, 1000);

  if (!UUID.test(businessId))
    return { ok: false, message: "Something went wrong. Reload the page." };
  if (!contactName) return { ok: false, message: "Add your name." };
  if (!ROLES.includes(role))
    return { ok: false, message: "Pick how you're connected to the business." };

  const phoneDigits = contactPhone.replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 12) {
    return { ok: false, message: "Add a phone number we can reach you on." };
  }
  if (abnText && !isValidAbn(abnText)) {
    return {
      ok: false,
      message: "That ABN doesn't look right. Check it, or leave it blank.",
    };
  }
  const tier = tierText ? Number(tierText) : null;
  if (tier !== null && !(Number.isInteger(tier) && tier >= 1 && tier <= 5)) {
    return { ok: false, message: "Pick a locality option, or Not sure." };
  }
  if (formData.get("confirm") !== "yes") {
    return {
      ok: false,
      message: "Tick the box to confirm you can manage this listing.",
    };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId)
    return {
      ok: false,
      message: "You're signed out. Sign in again and retry.",
    };

  // RLS only allows a pending claim, in your own name, on a published community listing.
  const { error } = await supabase.from("claims").insert({
    business_id: businessId,
    user_id: userId,
    contact_name: contactName,
    contact_phone: contactPhone,
    contact_email:
      typeof data?.claims.email === "string" ? data.claims.email : null,
    role,
    abn: abnText || null,
    requested_tier_id: tier,
    evidence: evidence || null,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "You already have a claim waiting for this listing.",
      };
    }
    console.error("Claim failed:", error.message);
    return { ok: false, message: "That didn't send. Try again in a minute." };
  }

  revalidatePath("/account");
  return {
    ok: true,
    message:
      "Thanks, your claim is in. We'll check it and you can follow it on your account page.",
  };
}
