"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

type BusinessUpdate = Database["public"]["Tables"]["businesses"]["Update"];

export type BulkResult = { ok: boolean; message: string } | null;

// What each bulk action changes on the selected listings, and how to say it was done.
const ACTIONS: Record<string, { changes: () => BusinessUpdate; done: string }> = {
  publish: { changes: () => ({ status: "published" }), done: "Published" },
  hide: { changes: () => ({ status: "hidden" }), done: "Hid" },
  close: { changes: () => ({ status: "closed" }), done: "Closed" },
  checked: { changes: () => ({ last_checked_at: new Date().toISOString() }), done: "Marked as checked:" },
  not_duplicate: { changes: () => ({ possible_duplicate_of: null }), done: "Cleared the duplicate flag on" },
};

const UUID = /^[0-9a-f-]{36}$/i;

const listings = (n: number) => `${n} ${n === 1 ? "listing" : "listings"}`;

export async function bulkUpdate(_prev: BulkResult, formData: FormData): Promise<BulkResult> {
  const action = String(formData.get("action") ?? "");
  const ids = formData
    .getAll("ids")
    .map(String)
    .filter((id) => UUID.test(id));
  const step = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : undefined;
  if (!step) return { ok: false, message: "Choose an action." };
  if (ids.length === 0) {
    return { ok: false, message: "Nothing changed. Tick at least one listing first." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const actorId = data?.claims.sub;
  if (!actorId) return { ok: false, message: "You're signed out. Sign in again and retry." };

  // RLS makes sure only admins can do this. select() returns the rows that changed.
  const { data: updated, error } = await supabase
    .from("businesses")
    .update(step.changes())
    .in("id", ids)
    .select("id");
  if (error) return { ok: false, message: `Nothing changed: ${error.message}` };

  const changedIds = (updated ?? []).map((row) => row.id);
  if (changedIds.length === 0) {
    return { ok: false, message: "Nothing changed. You may not have permission for these listings." };
  }

  const { error: auditError } = await supabase.from("audit_log").insert(
    changedIds.map((id) => ({
      actor_id: actorId,
      action: `listing.${action}`,
      target_table: "businesses",
      target_id: id,
    })),
  );
  if (auditError) console.error("Audit log failed:", auditError.message);

  revalidatePath("/admin");
  return { ok: true, message: `${step.done} ${listings(changedIds.length)}.` };
}
