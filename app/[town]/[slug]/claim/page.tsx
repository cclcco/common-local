import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLiveTown } from "@/lib/towns";
import { ClaimForm } from "./claim-form";

type Params = { town: string; slug: string };

export const metadata: Metadata = {
  title: "Claim a listing | Common Local",
  robots: { index: false },
};

export default async function ClaimPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { town: townSlug, slug } = await params;
  const town = await getLiveTown(townSlug);
  if (!town) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) redirect(`/login?next=/${townSlug}/${slug}/claim`);

  const { data: b } = await supabase
    .from("businesses")
    .select("id, name, slug, suburb, listing_type, categories(name)")
    .eq("town_id", town.id)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!b) notFound();

  const [{ data: tiers }, { data: waiting }] = await Promise.all([
    supabase
      .from("ownership_tiers")
      .select("id, name, description")
      .order("id", { ascending: false }),
    supabase
      .from("claims")
      .select("id, created_at")
      .eq("business_id", b.id)
      .eq("user_id", userId)
      .eq("status", "pending")
      .maybeSingle(),
  ]);

  const listingUrl = `/${town.slug}/${b.slug}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <nav className="text-sm text-[#8A857A]">
        <Link href={listingUrl} className="underline">
          Back to {b.name}
        </Link>
      </nav>

      <div>
        <h1 className="text-2xl font-bold">Claim {b.name}</h1>
        <p className="text-[#8A857A]">
          {[b.categories?.name, b.suburb].filter(Boolean).join(" · ")}
        </p>
      </div>

      {b.listing_type === "owner_approved" ? (
        <p className="rounded-xl border border-[#8A857A]/30 bg-white p-6">
          This listing is already managed by its owner. If that should be you,
          use Something wrong on the listing to tell us.
        </p>
      ) : waiting ? (
        <div className="space-y-3 rounded-xl border border-[#8A857A]/30 bg-white p-6">
          <p>
            You asked to claim this listing on{" "}
            {new Date(waiting.created_at).toLocaleDateString("en-AU")}.
            It&apos;s waiting for review.
          </p>
          <Link href="/account" className="underline">
            Follow it on your account page
          </Link>
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-[#1A3A5C] p-5 text-sm text-white">
            <p className="font-semibold">How we check</p>
            <p>
              We call the number on the listing, or match your ABN on the public
              ABN register. Once approved, the listing shows ◎ Owner approved
              and you can keep its details up to date. Claiming is free.
            </p>
          </div>
          <ClaimForm businessId={b.id} tiers={tiers ?? []} />
        </>
      )}
    </div>
  );
}
