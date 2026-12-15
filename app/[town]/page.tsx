import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLiveTown } from "@/lib/towns";

const PAGE_SIZE = 24;

type Params = { town: string };
type Search = {
  q?: string;
  category?: string;
  suburb?: string;
  owner?: string;
  page?: string;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const town = await getLiveTown((await params).town);
  return {
    title: town
      ? `${town.name} local directory | Common Local`
      : "Common Local",
    description: town
      ? `Find local businesses, trades and services in ${town.name}. When you need to ask around.`
      : undefined,
  };
}

function monthYear(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("en-AU", {
        month: "long",
        year: "numeric",
      })
    : null;
}

export default async function DirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const town = await getLiveTown((await params).town);
  if (!town) notFound();

  const search = await searchParams;
  // Strip characters that would break the search filter.
  const q = (search.q ?? "").replace(/[,()%]/g, " ").trim();
  const page = Math.max(1, Number(search.page) || 1);
  const ownerOnly = search.owner === "1";

  const supabase = await createClient();
  const [{ data: categories }, { data: postcodes }] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("sort_order"),
    supabase.from("postcodes").select("suburb").eq("town_id", town.id),
  ]);
  const suburbs = [...new Set((postcodes ?? []).map((p) => p.suburb))].sort();
  const category = (categories ?? []).find((c) => c.slug === search.category);
  const suburb = suburbs.find((s) => s === search.suburb);

  let query = supabase
    .from("businesses")
    .select(
      "id, slug, name, suburb, phone, address, description, listing_type, last_checked_at, updated_at, categories(name), ownership_tiers(id, name)",
      { count: "exact" },
    )
    .eq("town_id", town.id)
    .eq("status", "published");

  if (q) {
    // "mechanic" should also find everything in the Mechanic category.
    const matchingCategories = (categories ?? [])
      .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
      .map((c) => c.id);
    const conditions = [`name.ilike.%${q}%`, `description.ilike.%${q}%`];
    if (matchingCategories.length > 0) {
      conditions.push(`category_id.in.(${matchingCategories.join(",")})`);
    }
    query = query.or(conditions.join(","));
  }
  if (category) query = query.eq("category_id", category.id);
  if (suburb) query = query.eq("suburb", suburb);
  if (ownerOnly) query = query.eq("listing_type", "owner_approved");

  const from = (page - 1) * PAGE_SIZE;
  const {
    data: listings,
    count,
    error,
  } = await query
    .order("listing_type", { ascending: false }) // owner approved first
    .order("name")
    .range(from, from + PAGE_SIZE - 1);

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(q || category || suburb || ownerOnly);

  // Builds a link that keeps the current search and filters.
  const href = (pageNumber: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category.slug);
    if (suburb) sp.set("suburb", suburb);
    if (ownerOnly) sp.set("owner", "1");
    if (pageNumber > 1) sp.set("page", String(pageNumber));
    const s = sp.toString();
    return s ? `/${town.slug}?${s}` : `/${town.slug}`;
  };

  return (
    <div className="space-y-6">
      {/* Search */}
      <section className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1A3A5C]">Find it local</h1>
          <p className="text-[#8A857A]">
            When you need to ask around in {town.name}.
          </p>
        </div>

        <form
          method="get"
          action={`/${town.slug}`}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#8A857A]/30 bg-white p-4"
        >
          <input
            name="q"
            defaultValue={q}
            placeholder="Try mechanic, cakes, earthworks"
            className="min-w-60 flex-1 rounded-md border border-[#8A857A] px-3 py-2"
          />
          <select
            name="category"
            defaultValue={category?.slug ?? ""}
            className="rounded-md border border-[#8A857A] bg-white px-3 py-2"
          >
            <option value="">Any category</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            name="suburb"
            defaultValue={suburb ?? ""}
            className="rounded-md border border-[#8A857A] bg-white px-3 py-2"
          >
            <option value="">All suburbs</option>
            {suburbs.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="owner"
              value="1"
              defaultChecked={ownerOnly}
            />
            ◎ Owner approved only
          </label>
          <button className="rounded-md bg-[#1A3A5C] px-5 py-2 font-medium text-white">
            Search
          </button>
        </form>
      </section>

      {/* Results */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>
          {total === 0
            ? "No listings found"
            : `Showing ${from + 1}-${Math.min(from + PAGE_SIZE, total)} of ${total} listings in ${town.name}`}
        </p>
        {filtered && (
          <Link href={`/${town.slug}`} className="underline">
            Clear search and filters
          </Link>
        )}
      </div>

      {error ? (
        <p className="text-[#9C4A2A]">
          Something went wrong loading listings. Try again shortly.
        </p>
      ) : total === 0 ? (
        <div className="rounded-xl border border-dashed border-[#8A857A]/50 bg-white p-10 text-center">
          <p className="font-medium">Nothing matches that yet.</p>
          <p className="text-sm text-[#8A857A]">
            Try a different word, or clear the filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(listings ?? []).map((b) => {
            const owner = b.listing_type === "owner_approved";
            const checked = monthYear(owner ? b.updated_at : b.last_checked_at);
            return (
              <Link
                key={b.id}
                href={`/${town.slug}/${b.slug}`}
                className="flex flex-col gap-3 rounded-xl border border-[#8A857A]/30 bg-white p-5 hover:border-[#1A3A5C]"
              >
                <div className="flex items-start gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#F1EBDE] text-lg font-semibold text-[#1A3A5C]">
                    {b.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="font-semibold">{b.name}</h2>
                    <p className="text-sm text-[#8A857A]">
                      {[b.categories?.name, b.suburb]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>

                {owner ? (
                  <p className="text-sm font-medium text-[#3F6E6B]">
                    ◎ Owner approved
                    {b.ownership_tiers ? ` · ${b.ownership_tiers.name}` : ""}
                  </p>
                ) : (
                  <p className="text-sm text-[#8A857A]">Community listing</p>
                )}

                {b.description && (
                  <p className="line-clamp-2 text-sm">{b.description}</p>
                )}
                {!owner && (b.phone || b.address) && (
                  <p className="text-sm">
                    {[b.phone, b.address].filter(Boolean).join(" · ")}
                  </p>
                )}

                <p className="mt-auto text-xs text-[#8A857A]">
                  {owner
                    ? `Updated by the owner${checked ? ` ${checked}` : ""}`
                    : `From public sources${checked ? `, ${checked}` : ""}. May be out of date.`}
                </p>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={href(page - 1)}
                className="rounded-md border border-[#8A857A]/50 bg-white px-3 py-1"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={href(page + 1)}
                className="rounded-md border border-[#8A857A]/50 bg-white px-3 py-1"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
