"use server";

import { createClient } from "@/lib/supabase/server";

const REASONS = ["phone_dead", "closed", "wrong_details", "duplicate", "other"];

export type ReportState = { ok: boolean; message: string } | null;

// A visitor reports a problem with a listing. No account needed.
export async function reportListing(
  _previous: ReportState,
  formData: FormData,
): Promise<ReportState> {
  // Bots fill in every field; people never see this one. Pretend it worked.
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: true, message: "Thanks. We'll check it and fix the listing." };
  }

  const businessId = String(formData.get("business_id") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);

  if (!REASONS.includes(reason))
    return { ok: false, message: "Pick what's wrong first." };
  if (reason === "other" && !note) {
    return { ok: false, message: "Tell us what's wrong in the box below." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_report", {
    p_business_id: businessId,
    p_reason: reason,
    p_note: note || undefined,
  });

  if (error) {
    console.error("Report failed:", error.message);
    return { ok: false, message: "That didn't send. Try again in a minute." };
  }
  return { ok: true, message: "Thanks. We'll check it and fix the listing." };
}
