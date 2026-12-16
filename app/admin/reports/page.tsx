import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { handleReport } from "./actions";

const REASONS: Record<string, string> = {
  phone_dead: "Phone doesn't work",
  closed: "Business has closed",
  wrong_details: "Details are wrong",
  duplicate: "Listed twice",
  other: "Something else",
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show } = await searchParams;
  const showResolved = show === "resolved";

  const supabase = await createClient();
  const [{ data: reports, error }, { count: openCount }] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "id, reason, note, created_at, businesses(id, name, slug, status, phone, towns(slug))",
      )
      .eq("resolved", showResolved)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("resolved", false),
  ]);

  const tab = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${
      active
        ? "border-[#1A3A5C] bg-[#1A3A5C] text-white"
        : "border-[#8A857A]/50 bg-white"
    }`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-[#8A857A]">
          Problems visitors reported on listings. Fix the listing, then resolve
          the report.
        </p>
      </div>

      <div className="flex gap-2">
        <Link href="/admin/reports" className={tab(!showResolved)}>
          Open {openCount ?? 0}
        </Link>
        <Link href="/admin/reports?show=resolved" className={tab(showResolved)}>
          Resolved
        </Link>
      </div>

      {error ? (
        <p className="text-[#9C4A2A]">
          Could not load reports: {error.message}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#8A857A]/30 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#8A857A]/30 text-xs uppercase tracking-wide text-[#8A857A]">
              <tr>
                <th className="px-4 py-3">Reported</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3">Note</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {(reports ?? []).map((r) => {
                const b = r.businesses;
                const live = b?.status === "published" && b.towns;
                return (
                  <tr
                    key={r.id}
                    className="border-b border-[#8A857A]/15 align-top last:border-0"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-[#8A857A]">
                      {new Date(r.created_at).toLocaleString("en-AU", {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">
                        {b?.name ?? "(listing deleted)"}
                      </div>
                      {b && (
                        <div className="space-x-3 text-xs">
                          {live && b.towns && (
                            <a
                              href={`/${b.towns.slug}/${b.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline"
                            >
                              View listing
                            </a>
                          )}
                          <Link
                            href={`/admin?q=${encodeURIComponent(b.name)}`}
                            className="underline"
                          >
                            Find in All listings
                          </Link>
                          <span className="capitalize text-[#8A857A]">
                            {b.status}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {REASONS[r.reason] ?? r.reason}
                      {r.reason === "phone_dead" && b?.phone && (
                        <div className="text-xs text-[#8A857A]">
                          Listed: {b.phone}
                        </div>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 break-words">
                      {r.note ?? <span className="text-[#8A857A]">-</span>}
                    </td>
                    <td className="px-4 py-3">
                      <form
                        action={handleReport}
                        className="flex flex-wrap gap-2"
                      >
                        <input type="hidden" name="report_id" value={r.id} />
                        {showResolved ? (
                          <button
                            name="intent"
                            value="reopen"
                            className="rounded-md border border-[#8A857A]/50 px-3 py-1"
                          >
                            Reopen
                          </button>
                        ) : (
                          <>
                            <button
                              name="intent"
                              value="resolve"
                              className="rounded-md bg-[#1A3A5C] px-3 py-1 text-white"
                            >
                              Resolve
                            </button>
                            {b && b.status !== "closed" && (
                              <button
                                name="intent"
                                value="close_listing"
                                className="rounded-md border border-[#9C4A2A]/50 px-3 py-1 text-[#9C4A2A]"
                              >
                                Close listing
                              </button>
                            )}
                          </>
                        )}
                      </form>
                    </td>
                  </tr>
                );
              })}
              {(reports ?? []).length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[#8A857A]"
                  >
                    {showResolved
                      ? "No resolved reports yet."
                      : "No open reports. All clear."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
