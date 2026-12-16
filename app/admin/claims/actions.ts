"use server";

import { revalidatePath } from "next/cache";
import { sendEmail, siteUrl } from "@/lib/email";
import { claimApprovedEmail, claimRejectedEmail } from "@/lib/emails/claims";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// Approve or reject a claim, then email the claimant. The database functions check the
// caller is an admin and do every change in one transaction. A failed email never undoes it.
export async function reviewClaim(formData: FormData) {
  const claimId = String(formData.get("claim_id") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);
  if (!UUID.test(claimId)) return;

  const supabase = await createClient();

  // Who to tell, read before the decision changes anything.
  const { data: claim } = await supabase
    .from("claims")
    .select(
      "contact_name, contact_email, businesses(id, name, slug, towns(slug))",
    )
    .eq("id", claimId)
    .maybeSingle();

  let tier: number | null = null;
  if (intent === "approve") {
    tier = Number(formData.get("tier_id"));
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

  const b = claim?.businesses;
  if (claim?.contact_email && b) {
    if (intent === "approve") {
      const { data: t } = await supabase
        .from("ownership_tiers")
        .select("name")
        .eq("id", tier!)
        .maybeSingle();
      await sendEmail({
        to: claim.contact_email,
        ...claimApprovedEmail({
          name: claim.contact_name,
          listingName: b.name,
          tierName: t?.name ?? null,
          manageUrl: `${siteUrl()}/account/listings/${b.id}`,
          listingUrl: b.towns ? `${siteUrl()}/${b.towns.slug}/${b.slug}` : null,
        }),
      });
    } else {
      await sendEmail({
        to: claim.contact_email,
        ...claimRejectedEmail({
          name: claim.contact_name,
          listingName: b.name,
          note: note || null,
        }),
      });
    }
  }

  revalidatePath("/admin/claims");
  revalidatePath("/admin");
}
