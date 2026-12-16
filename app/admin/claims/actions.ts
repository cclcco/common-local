"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// Approve or reject a claim. The database functions check the caller is an admin
// and do every change in one transaction.
export async function reviewClaim(formData: FormData) {
  const claimId = String(formData.get("claim_id") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);
  if (!UUID.test(claimId)) return;

  const supabase = await createClient();

  if (intent === "approve") {
    const tier = Number(formData.get("tier_id"));
    if (!Number.isInteger(tier) || tier < 1 || tier > 5)
      throw new Error("Pick a tier first");
    const { error } = await supabase.rpc("approve_claim", {
      p_claim_id: claimId,
      p_tier_id: tier,
      p_note: note || undefined,
    });
    if (error) throw new Error(error.message);
  } else if (intent === "reject") {
    const { error } = await supabase.rpc("reject_claim", {
      p_claim_id: claimId,
      p_note: note || undefined,
    });
    if (error) throw new Error(error.message);
  } else {
    return;
  }

  revalidatePath("/admin/claims");
  revalidatePath("/admin");
}
