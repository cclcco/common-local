"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

type BusinessUpdate = Database["public"]["Tables"]["businesses"]["Update"];

// What each bulk action changes on the selected listings.
const ACTIONS: Record<string, () => BusinessUpdate> = {
  publish: () => ({ status: "published" }),
  hide: () => ({ status: "hidden" }),
  close: () => ({ status: "closed" }),
  checked: () => ({ last_checked_at: new Date().toISOString() }),
  not_duplicate: () => ({ possible_duplicate_of: null }),
};

const UUID = /^[0-9a-f-]{36}$/i;

export async function bulkUpdate(formData: FormData) {
  const action = String(formData.get("action") ?? "");
  const ids = formData
    .getAll("ids")
    .map(String)
    .filter((id) => UUID.test(id));
  const changes = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : undefined;
  if (!changes || ids.length === 0) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const actorId = data?.claims.sub;
  if (!actorId) throw new Error("Not signed in");

  // RLS makes sure only admins can do this.
  const { error } = await supabase
    .from("businesses")
    .update(changes())
    .in("id", ids);
  if (error) throw new Error(error.message);

  const { error: auditError } = await supabase.from("audit_log").insert(
    ids.map((id) => ({
      actor_id: actorId,
      action: `listing.${action}`,
      target_table: "businesses",
      target_id: id,
    })),
  );
  if (auditError) console.error("Audit log failed:", auditError.message);

  revalidatePath("/admin");
}
