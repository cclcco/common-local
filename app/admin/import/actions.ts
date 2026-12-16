"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  parseCsv,
  planImport,
  type ExistingListing,
  type Lookups,
  type PreviewRow,
} from "@/lib/import/listing-csv";

export type ImportState = {
  fileName: string;
  fileErrors: string[];
  warnings: string[];
  rows: PreviewRow[];
  imported: number | null; // null until the Import button has run
} | null;

const MAX_BYTES = 900_000; // Next.js accepts up to 1 MB per server action
const MAX_ROWS = 1000;
const TOWN_SLUG = "port-hedland";

type Supabase = Awaited<ReturnType<typeof createClient>>;

function fail(message: string, fileName = ""): ImportState {
  return {
    fileName,
    fileErrors: [message],
    warnings: [],
    rows: [],
    imported: null,
  };
}

// Every listing in the town, 1,000 at a time (the API returns at most 1,000 per request).
async function loadExisting(supabase: Supabase, townId: string) {
  const all: ExistingListing[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("businesses")
      .select("id, name, slug, phone, abn")
      .eq("town_id", townId)
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length < 1000) return all;
  }
}

// "Check file" and "Import" both come here. Every check runs again on Import,
// so what gets saved always matches the file as it is now.
export async function importListings(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const save = formData.get("intent") === "import";

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0)
    return fail("Choose a CSV file first.");
  if (file.size > MAX_BYTES) {
    return fail(
      "The file is over 900 KB. Split it into smaller files.",
      file.name,
    );
  }

  const { rows, missing, parseErrors } = parseCsv(await file.text());
  if (missing.length > 0) {
    return fail(
      `Missing columns: ${missing.join(", ")}. Export the Listings tab of the capture sheet as CSV.`,
      file.name,
    );
  }
  if (rows.length === 0) return fail("The file has no rows.", file.name);
  if (rows.length > MAX_ROWS) {
    return fail(
      `The file has ${rows.length} rows. Import ${MAX_ROWS} or fewer at a time.`,
      file.name,
    );
  }

  const supabase = await createClient();
  const { data: town } = await supabase
    .from("towns")
    .select("id")
    .eq("slug", TOWN_SLUG)
    .single();
  if (!town) return fail("Port Hedland isn't in the towns table.", file.name);

  const [{ data: categories }, { data: postcodes }, existing] =
    await Promise.all([
      supabase.from("categories").select("id, name"),
      supabase.from("postcodes").select("id, suburb").eq("town_id", town.id),
      loadExisting(supabase, town.id),
    ]);

  const lookups: Lookups = {
    categories: new Map(
      (categories ?? []).map((c) => [c.name.toLowerCase(), c.id]),
    ),
    suburbs: new Map(
      (postcodes ?? []).map((p) => [
        p.suburb.toLowerCase(),
        { suburb: p.suburb, postcodeId: p.id },
      ]),
    ),
  };

  const { preview, inserts } = planImport(rows, lookups, existing);
  const state: ImportState = {
    fileName: file.name,
    fileErrors: [],
    warnings: parseErrors,
    rows: preview,
    imported: null,
  };
  if (!save) return state;
  if (inserts.length === 0) return { ...state, imported: 0 };

  const { data: claims } = await supabase.auth.getClaims();
  const actorId = claims?.claims.sub;
  if (!actorId)
    return fail("You're signed out. Sign in again and retry.", file.name);

  // One request, so either every row goes in or none do. RLS only allows admins.
  const { data: created, error } = await supabase
    .from("businesses")
    .insert(
      inserts.map(({ listing }) => ({
        ...listing,
        town_id: town.id,
        listing_type: "community" as const,
        status: "draft" as const,
        source: "facebook_group" as const,
      })),
    )
    .select("id, slug");
  if (error) return fail(`Nothing was imported: ${error.message}`, file.name);

  const lineBySlug = new Map(inserts.map((i) => [i.listing.slug, i.line]));
  const { error: auditError } = await supabase.from("audit_log").insert(
    created.map((b) => ({
      actor_id: actorId,
      action: "listing.import",
      target_table: "businesses",
      target_id: b.id,
      details: { file: file.name, row: lineBySlug.get(b.slug) ?? null },
    })),
  );
  if (auditError) console.error("Audit log failed:", auditError.message);

  revalidatePath("/admin");
  return { ...state, imported: created.length };
}
