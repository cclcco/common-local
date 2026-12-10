import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { bulkUpdate } from "./actions";
import { SelectAll } from "./select-all";

const PAGE_SIZE = 50;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
  { key: "hidden", label: "Hidden" },
  { key: "closed", label: "Closed" },
  { key: "duplicates", label: "Possible duplicates" },
  { key: "reported", label: "Reported" },
  { key: "stale", label: "Not checked in 12 months" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const COLUMNS =
  "id, name, category, suburb, phone, status, source, source_detail, last_checked_at, is_possible_duplicate, is_reported, is_stale";

type Params = { q?: string; filter?: string; page?: string };

// Builds an /admin link that keeps the search and filter.
function href({
  q,
  filter,
  page,
}: {
  q: string;
  filter: FilterKey;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (filter !== "all") sp.set("filter", filter);
  if (page && page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `/admin?${s}` : "/admin";
}

export default async function AllListingsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  // Strip characters that would break the search filter.
  const q = (params.q ?? "").replace(/[,()%]/g, " ").trim();
  const filter: FilterKey = FILTERS.some((f) => f.key === params.filter)
    ? (params.filter as FilterKey)
    : "all";
  const page = Math.max(1, Number(params.page) || 1);

  const supabase = await createClient();

  // One query builder for both the table and the chip counts.
  function listings(f: FilterKey, head = false) {
    let query = supabase
      .from("admin_listings")
      .select(COLUMNS, { count: "exact", head });

    if (q) {
      query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,abn.ilike.%${q}%`);
    }

    switch (f) {
      case "published":
      case "draft":
      case "hidden":
      case "closed":
        query = query.eq("status", f);
        break;
      case "duplicates":
        query = query.eq("is_possible_duplicate", true);
        break;
      case "reported":
        query = query.eq("is_reported", true);
        break;
      case "stale":
        query = query.eq("is_stale", true);
        break;
    }
    return query;
  }

  const from = (page - 1) * PAGE_SIZE;
  const [result, counts] = await Promise.all([
    listings(filter)
      .order("name")
      .range(from, from + PAGE_SIZE - 1),
    Promise.all(FILTERS.map((f) => listings(f.key, true))),
  ]);

  const rows = result.data ?? [];
  const total = result.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      {/* Title and search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">All listings</h1>
          <p className="text-sm text-[#8A857A]">{total} listings</p>
        </div>
        <form method="get" action="/admin" className="flex gap-2">
          {filter !== "all" && (
            <input type="hidden" name="filter" value={filter} />
          )}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, phone or ABN"
            className="w-72 rounded-md border border-[#8A857A] bg-white px-3 py-2 text-sm"
          />
          <button className="rounded-md bg-[#1A3A5C] px-4 py-2 text-sm font-medium text-white">
            Search
          </button>
        </form>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f, i) => {
          const active = f.key === filter;
          return (
            <Link
              key={f.key}
              href={href({ q, filter: f.key })}
              className={`rounded-full border px-3 py-1 text-sm ${
                active
                  ? "border-[#1A3A5C] bg-[#1A3A5C] text-white"
                  : "border-[#8A857A]/50 bg-white hover:border-[#1A3A5C]"
              }`}
            >
              {f.label}{" "}
              <span className={active ? "opacity-80" : "text-[#8A857A]"}>
                {counts[i].count ?? 0}
              </span>
            </Link>
          );
        })}
      </div>

      {result.error ? (
        <p className="text-[#9C4A2A]">
          Could not load listings: {result.error.message}
        </p>
      ) : (
        <form action={bulkUpdate} className="space-y-3">
          {/* Bulk action bar */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[#8A857A]">With selected:</span>
            <ActionButton value="publish">Publish</ActionButton>
            <ActionButton value="hide">Hide</ActionButton>
            <ActionButton value="checked">Mark as checked</ActionButton>
            <ActionButton value="not_duplicate">Not a duplicate</ActionButton>
            <ActionButton value="close" danger>
              Close
            </ActionButton>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-[#8A857A]/30 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#8A857A]/30 text-xs uppercase tracking-wide text-[#8A857A]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <SelectAll />
                  </th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Suburb</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Last checked</th>
                  <th className="px-4 py-3">Flags</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-[#8A857A]/15 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        name="ids"
                        value={row.id ?? ""}
                        aria-label={`Select ${row.name}`}
                      />
                    </td>
                    <td className="px-4 py-3 font-medium">{row.name}</td>
                    <td className="px-4 py-3">{row.category ?? "-"}</td>
                    <td className="px-4 py-3">{row.suburb ?? "-"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.phone ?? "-"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      {row.source_detail ?? row.source}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.last_checked_at
                        ? new Date(row.last_checked_at).toLocaleDateString(
                            "en-AU",
                          )
                        : "Never"}
                    </td>
                    <td className="space-x-1 px-4 py-3 whitespace-nowrap">
                      {row.is_possible_duplicate && <Flag>Duplicate?</Flag>}
                      {row.is_reported && <Flag>Reported</Flag>}
                      {row.is_stale && <Flag>Stale</Flag>}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-[#8A857A]"
                    >
                      No listings match.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </form>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <Link
              href={href({ q, filter, page: page - 1 })}
              className="rounded-md border border-[#8A857A]/50 bg-white px-3 py-1"
            >
              Previous
            </Link>
          )}
          {page < totalPages && (
            <Link
              href={href({ q, filter, page: page + 1 })}
              className="rounded-md border border-[#8A857A]/50 bg-white px-3 py-1"
            >
              Next
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function ActionButton({
  value,
  danger = false,
  children,
}: {
  value: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      name="action"
      value={value}
      className={`rounded-md border bg-white px-3 py-1 ${
        danger
          ? "border-[#9C4A2A]/50 text-[#9C4A2A] hover:bg-[#9C4A2A]/10"
          : "border-[#8A857A]/50 hover:border-[#1A3A5C]"
      }`}
    >
      {children}
    </button>
  );
}

const STATUS_STYLES: Record<string, string> = {
  published: "bg-[#3F6E6B]/15 text-[#3F6E6B]",
  draft: "bg-[#EB9C26]/20 text-[#9C4A2A]",
  hidden: "bg-[#EB9C26]/20 text-[#9C4A2A]",
  closed: "bg-[#8A857A]/20 text-[#1D2A31]",
};

function StatusBadge({ status }: { status: string | null }) {
  if (!status) return null;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[status] ?? ""}`}
    >
      {status}
    </span>
  );
}

function Flag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full bg-[#9C4A2A]/10 px-2 py-0.5 text-xs text-[#9C4A2A]">
      {children}
    </span>
  );
}
