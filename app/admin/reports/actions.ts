"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// Resolve, reopen, or close the listing behind a report. RLS lets only admins do any of it.
export async function handleReport(formData: FormData) {
  const reportId = String(formData.get("report_id") ?? "");
  const intent = String(formData.get("intent") ?? "");
  if (!UUID.test(reportId)) return;

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const actorId = claims?.claims.sub;
  if (!actorId) throw new Error("Not signed in");

  const { data: report } = await supabase
    .from("reports")
    .select("id, business_id, reason")
    .eq("id", reportId)
    .maybeSingle();
  if (!report) throw new Error("Report not found");

  const audit: { action: string; target_table: string; target_id: string }[] =
    [];

  if (intent === "close_listing") {
    const { error } = await supabase
      .from("businesses")
      .update({ status: "closed" })
      .eq("id", report.business_id);
    if (error) throw new Error(error.message);

    // A closed listing needs no open reports: resolve them all.
    const { data: resolved } = await supabase
      .from("reports")
      .update({ resolved: true })
      .eq("business_id", report.business_id)
      .eq("resolved", false)
      .select("id");

    audit.push({
      action: "listing.close",
      target_table: "businesses",
      target_id: report.business_id,
    });
    for (const r of resolved ?? []) {
      audit.push({
        action: "report.resolve",
        target_table: "reports",
        target_id: r.id,
      });
    }
  } else if (intent === "resolve" || intent === "reopen") {
    const { error } = await supabase
      .from("reports")
      .update({ resolved: intent === "resolve" })
      .eq("id", report.id);
    if (error) throw new Error(error.message);
    audit.push({
      action: `report.${intent}`,
      target_table: "reports",
      target_id: report.id,
    });
  } else {
    return;
  }

  const { error: auditError } = await supabase.from("audit_log").insert(
    audit.map((a) => ({
      ...a,
      actor_id: actorId,
      details: { reason: report.reason },
    })),
  );
  if (auditError) console.error("Audit log failed:", auditError.message);

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
}
