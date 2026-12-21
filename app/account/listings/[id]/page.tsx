import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ListingForm } from "./listing-form";

export const metadata: Metadata = {
  title: "Manage your listing | Common Local",
  robots: { index: false },
};

export default async function ManageListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) redirect(`/login?next=/account/listings/${id}`);

  const { data: b } = await supabase
    .from("businesses")
    .select(
      "id, name, legal_name, slug, suburb, other_suburbs, other_locations, abn, status, description, phone, email, website, facebook_url, instagram_url, address, hours, premise_type, updated_at, categories(name), ownership_tiers(name), towns(slug)"
    )
    .eq("id", id)
    .eq("owner_id", userId)
    .maybeSingle();
  if (!b) notFound();

  const publicUrl = b.towns ? `/${b.towns.slug}/${b.slug}` : null;
  const locked = [
    ["Business name", b.name],
    ["Legal name", b.legal_name ?? "Same as business name"],
    ["Category", b.categories?.name ?? "Not set"],
    ["Suburb", b.suburb ?? "Not set"],
    ...(b.other_suburbs.length > 0 ? [["Other suburbs", b.other_suburbs.join(", ")]] : []),
    ...(b.other_locations.length > 0 ? [["Also in", [...b.other_locations].sort().join(", ")]] : []),
    ["ABN", b.abn ?? "Not set"],
    ["Locality tier", b.ownership_tiers?.name ?? "Not set"],
  ];

  return (
    <main className="min-h-screen bg-[#F1EBDE] p-6 text-[#1D2A31]">
      <div className="mx-auto max-w-3xl space-y-6">
        <nav className="flex gap-4 text-sm">
          <Link href="/account" className="underline">
            Your account
          </Link>
          {publicUrl && b.status === "published" && (
            <Link href={publicUrl} className="underline">
              View your listing
            </Link>
          )}
        </nav>

        <div>
          <h1 className="text-2xl font-bold">Manage {b.name}</h1>
          <p className="text-sm text-[#8A857A]">
            ◎ Owner approved · Last updated{" "}
            {new Date(b.updated_at).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        <ListingForm listing={b} />

        <section className="space-y-3 rounded-xl border border-[#8A857A]/30 bg-white p-6 text-sm">
          <h2 className="font-semibold">Set by Common Local</h2>
          <dl className="grid gap-2 sm:grid-cols-[10rem_1fr]">
            {locked.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-[#8A857A]">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[#8A857A]">
            To change any of these, use Something wrong at the bottom of your listing and tell us
            what it should be.
          </p>
        </section>
      </div>
    </main>
  );
}
