import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getLiveTown } from "@/lib/towns";
import { ReportForm } from "./report-form";
import { joinPlaces, placeLine } from "@/lib/locations";

type Params = { town: string; slug: string };
type Search = { report?: string };

// One published listing in a live town. cache() shares it between the page and its metadata.
const getListing = cache(async (townSlug: string, slug: string) => {
  const town = await getLiveTown(townSlug);
  if (!town) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("businesses")
    .select(
      "id, name, legal_name, abn, slug, suburb, other_suburbs, other_locations, address, phone, email, website, facebook_url, instagram_url, description, hours, listing_type, last_checked_at, updated_at, categories(name, slug), ownership_tiers(id, name, description)"
    )
    .eq("town_id", town.id)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return data ? { town, listing: data } : null;
});

// "51824753556" -> "51 824 753 556", the way the ABR shows it.
function formatAbn(abn: string) {
  return abn.replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");
}

function monthYear(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("en-AU", { month: "long", year: "numeric" })
    : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { town, slug } = await params;
  const result = await getListing(town, slug);
  if (!result) return { title: "Listing not found | Common Local" };

  const { listing: b, town: t } = result;
  const where = b.suburb ?? t.name;
  return {
    title: `${b.name}, ${b.categories?.name ?? "local business"} in ${where} | Common Local`,
    description: b.description ?? `${b.name} in ${where}. Phone, address and details on Common Local.`,
  };
}

const COMPARISON = [
  ["Name, phone, category", true, true],
  ["Details checked by the owner", false, true],
  ["Halo and group membership", false, true],
  ["Locality tier and badges", false, true],
  ["2 photos and a 30 second video", false, true],
  ["Full service area", false, true],
  ["Noticeboard specials", false, true],
  ["Reply to reviews", false, true],
  ["Higher in search results", false, true],
] as const;

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { town: townSlug, slug } = await params;
  const { report } = await searchParams;
  const result = await getListing(townSlug, slug);
  if (!result) notFound();

  const { town, listing: b } = result;
  const owner = b.listing_type === "owner_approved";
  const checked = monthYear(owner ? b.updated_at : b.last_checked_at);
  const source = owner ? "Checked by the owner" : `Public source${checked ? ` · ${checked}` : ""}`;
  const where = b.suburb ?? town.name;
  const place = b.address ? `${b.address}, ${where} WA` : `${b.name}, ${where} WA`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

  // Details shown in the table; empty ones are left out, except hours.
  const rows: { label: string; value: React.ReactNode; note?: string; extra?: React.ReactNode }[] = [];
  if (b.phone) {
    rows.push({
      label: "Phone",
      value: <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`} className="underline">{b.phone}</a>,
      note: source,
      extra: (
        <Link
          href={`/${town.slug}/${b.slug}?report=phone_dead#report`}
          className="text-xs text-[#9C4A2A] underline"
        >
          Number not working?
        </Link>
      ),
    });
  }
  if (b.address) rows.push({ label: "Address", value: `${b.address}, ${where}`, note: source });
  // More than one location: the branches in town, then everywhere else.
  if (b.other_suburbs.length > 0 || b.other_locations.length > 0) {
    const local = [b.suburb, ...b.other_suburbs].filter((p): p is string => Boolean(p));
    rows.push({
      label: "Locations",
      value: (
        <>
          {local.length > 0 && <span className="block">In {town.name}: {joinPlaces(local)}</span>}
          {b.other_locations.length > 0 && (
            <span className="block">Also in {joinPlaces([...b.other_locations].sort())}</span>
          )}
        </>
      ),
      note: "Set by Common Local",
    });
  }
  if (b.categories) rows.push({ label: "Category", value: b.categories.name, note: "Set by Common Local" });
  rows.push(
    b.abn
      ? {
          label: "ABN",
          value: (
            <a
              href={`https://abr.business.gov.au/ABN/View?abn=${b.abn}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {formatAbn(b.abn)}
            </a>
          ),
          note: "Check it on the government's ABN Lookup",
        }
      : {
          label: "ABN",
          value: "ABN not listed",
          note: "Not every business needs an ABN. Some very small businesses don't have one.",
        }
  );
  rows.push({ label: "Hours", value: b.hours ?? "Not known" });
  if (b.email) rows.push({ label: "Email", value: <a href={`mailto:${b.email}`} className="underline">{b.email}</a> });
  for (const [label, url] of [
    ["Website", b.website],
    ["Facebook", b.facebook_url],
    ["Instagram", b.instagram_url],
  ] as const) {
    if (url) {
      rows.push({
        label,
        value: (
          <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">
            {url.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
        ),
      });
    }
  }

  // Structured data so search engines understand this is a local business.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: b.name,
    legalName: b.legal_name ?? undefined,
    description: b.description ?? undefined,
    telephone: b.phone ?? undefined,
    url: b.website ?? undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: b.address ?? undefined,
      addressLocality: where,
      addressRegion: "WA",
      addressCountry: "AU",
    },
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {!owner && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#1A3A5C] p-5 text-white">
          <p>
            <strong>Is this your business?</strong> We built this listing from public sources. Claim
            it free to check your details and get the ◎ halo.
          </p>
          <Link
            href={`/${town.slug}/${b.slug}/claim`}
            className="rounded-md bg-white px-4 py-2 text-sm font-medium text-[#1A3A5C]"
          >
            Claim this listing
          </Link>
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="text-sm text-[#8A857A]">
        <Link href={`/${town.slug}`} className="underline">
          Directory
        </Link>
        {b.categories && (
          <>
            {" / "}
            <Link href={`/${town.slug}?category=${b.categories.slug}`} className="underline">
              {b.categories.name}
            </Link>
          </>
        )}
        {" / "}
        <span>{b.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="space-y-5 rounded-xl border border-[#8A857A]/30 bg-white p-6">
          {/* Heading */}
          <div className="flex items-start gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#F1EBDE] text-2xl font-semibold text-[#1A3A5C]">
              {b.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{b.name}</h1>
              {b.legal_name && <p className="text-sm text-[#8A857A]">Legal name: {b.legal_name}</p>}
              <p className="text-[#8A857A]">{[b.categories?.name, placeLine(b) || where].filter(Boolean).join(" · ")}</p>
              <p className="mt-1 text-sm">
                {owner ? (
                  <span className="font-medium text-[#3F6E6B]">
                    ◎ Owner approved{b.ownership_tiers ? ` · ${b.ownership_tiers.name}` : ""}
                  </span>
                ) : (
                  <span className="text-[#8A857A]">Community listing · Not claimed by the owner · No tier yet</span>
                )}
              </p>
            </div>
          </div>

          {b.description && <p>{b.description}</p>}

          {/* Details */}
          <dl className="divide-y divide-dashed divide-[#8A857A]/40 border-t border-dashed border-[#8A857A]/40">
            {rows.map((row) => (
              <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr]">
                <dt className="text-sm text-[#8A857A]">{row.label}</dt>
                <dd>
                  {row.value}
                  {row.note && <span className="block text-xs text-[#8A857A]">{row.note}</span>}
                  {row.extra}
                </dd>
              </div>
            ))}
          </dl>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            {b.phone && (
              <a
                href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
                className="rounded-md bg-[#1A3A5C] px-5 py-2 font-medium text-white"
              >
                Call {b.phone}
              </a>
            )}
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-[#1A3A5C] px-5 py-2 font-medium text-[#1A3A5C]"
            >
              Directions
            </a>
          </div>

          {!owner && (
            <p className="text-sm text-[#8A857A]">
              This listing was added by Common Local from public and community sources. Details may
              be out of date.
            </p>
          )}
        </section>

        {/* Community vs owner approved */}
        {!owner && (
          <aside className="h-fit rounded-xl border border-[#8A857A]/30 bg-white p-6">
            <h2 className="font-semibold">Community listing vs ◎ owner approved</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-xs text-[#8A857A]">
                <tr>
                  <th className="py-2 text-left font-normal" />
                  <th className="py-2 font-normal">Community</th>
                  <th className="py-2 font-normal">Owner</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(([label, community, ownerHas]) => (
                  <tr key={label} className="border-t border-dashed border-[#8A857A]/40">
                    <td className="py-2">{label}</td>
                    <td className="py-2 text-center">{community ? "✓" : "-"}</td>
                    <td className="py-2 text-center text-[#3F6E6B]">{ownerHas ? "✓" : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </aside>
        )}
      </div>

      <ReportForm businessId={b.id} defaultReason={report} open={Boolean(report)} />
    </div>
  );
}
