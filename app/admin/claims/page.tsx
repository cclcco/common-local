import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { reviewClaim } from "./actions";

const TABS = [
  { key: "pending", label: "Waiting" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
] as const;

type Status = (typeof TABS)[number]["key"];

const ROLES: Record<string, string> = {
  owner: "Owns it",
  manager: "Manages it",
  authorised: "Authorised by the owner",
};

export default async function ClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show } = await searchParams;
  const status: Status = TABS.some((t) => t.key === show)
    ? (show as Status)
    : "pending";

  const supabase = await createClient();
  const [{ data: claims, error }, { data: tiers }, { count: waiting }] =
    await Promise.all([
      supabase
        .from("claims")
        .select(
          "id, status, contact_name, contact_phone, contact_email, role, abn, requested_tier_id, evidence, review_note, created_at, reviewed_at, businesses(id, name, slug, phone, abn, suburb, towns(slug))",
        )
        .eq("status", status)
        .order("created_at", { ascending: status === "pending" }) // oldest first while waiting
        .limit(100),
      supabase
        .from("ownership_tiers")
        .select("id, name")
        .order("id", { ascending: false }),
      supabase
        .from("claims")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

  const tierName = (id: number | null) =>
    tiers?.find((t) => t.id === id)?.name ?? "Not sure";
  const date = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString("en-AU", {
          day: "numeric",
          month: "short",
        })
      : "";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Claims</h1>
        <p className="text-sm text-[#8A857A]">
          Owners asking to manage a listing. Check them, then approve with a
          tier or reject.
        </p>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={
              t.key === "pending"
                ? "/admin/claims"
                : `/admin/claims?show=${t.key}`
            }
            className={`rounded-full border px-3 py-1 text-sm ${
              t.key === status
                ? "border-[#1A3A5C] bg-[#1A3A5C] text-white"
                : "border-[#8A857A]/50 bg-white"
            }`}
          >
            {t.label}
            {t.key === "pending" ? ` ${waiting ?? 0}` : ""}
          </Link>
        ))}
      </div>

      {error && (
        <p className="text-[#9C4A2A]">Could not load claims: {error.message}</p>
      )}

      {(claims ?? []).length === 0 && !error && (
        <p className="rounded-xl border border-dashed border-[#8A857A]/50 bg-white p-10 text-center text-[#8A857A]">
          {status === "pending" ? "No claims waiting." : "Nothing here yet."}
        </p>
      )}

      <div className="space-y-4">
        {(claims ?? []).map((c) => {
          const b = c.businesses;
          const abnCheck = !c.abn
            ? null
            : b?.abn === c.abn
              ? { label: "Matches the listing", good: true }
              : b?.abn
                ? { label: "Different from the listing", good: false }
                : { label: "Listing has no ABN to compare", good: false };

          return (
            <article
              key={c.id}
              className="grid gap-4 rounded-xl border border-[#8A857A]/30 bg-white p-5 lg:grid-cols-3"
            >
              {/* The listing */}
              <div className="space-y-1 text-sm">
                <p className="text-xs uppercase tracking-wide text-[#8A857A]">
                  Listing
                </p>
                <p className="text-base font-semibold">
                  {b?.name ?? "(deleted)"}
                </p>
                {b?.suburb && <p>{b.suburb}</p>}
                <p>Listed phone: {b?.phone ?? "none"}</p>
                <p>Listed ABN: {b?.abn ?? "none"}</p>
                {b?.towns && (
                  <a
                    href={`/${b.towns.slug}/${b.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    View listing
                  </a>
                )}
              </div>

              {/* The person */}
              <div className="space-y-1 text-sm">
                <p className="text-xs uppercase tracking-wide text-[#8A857A]">
                  Claimed {date(c.created_at)}
                </p>
                <p className="text-base font-semibold">
                  {c.contact_name ?? "(no name)"}
                </p>
                <p>{ROLES[c.role ?? ""] ?? "Role not given"}</p>
                <p>Phone: {c.contact_phone ?? "none"}</p>
                <p>Email: {c.contact_email ?? "not recorded"}</p>
                <p>
                  ABN: {c.abn ?? "not given"}
                  {abnCheck && (
                    <span
                      className={
                        abnCheck.good ? " text-[#3F6E6B]" : " text-[#9C4A2A]"
                      }
                    >
                      {" "}
                      ({abnCheck.label})
                    </span>
                  )}
                </p>
                <p>Says the business is: {tierName(c.requested_tier_id)}</p>
                {c.evidence && (
                  <p className="break-words text-[#8A857A]">{c.evidence}</p>
                )}
              </div>

              {/* The decision */}
              <div className="text-sm">
                {status === "pending" ? (
                  <form action={reviewClaim} className="space-y-3">
                    <input type="hidden" name="claim_id" value={c.id} />
                    <label className="block">
                      Tier
                      <select
                        name="tier_id"
                        required
                        defaultValue={c.requested_tier_id ?? ""}
                        className="mt-1 w-full rounded-md border border-[#8A857A] bg-white px-3 py-2"
                      >
                        <option value="">Choose a tier to approve</option>
                        {(tiers ?? []).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      Note (how you checked, or why not)
                      <input
                        name="note"
                        maxLength={500}
                        className="mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        name="intent"
                        value="approve"
                        className="rounded-md bg-[#3F6E6B] px-4 py-2 font-medium text-white"
                      >
                        Approve
                      </button>
                      <button
                        name="intent"
                        value="reject"
                        formNoValidate
                        className="rounded-md border border-[#9C4A2A]/50 px-4 py-2 text-[#9C4A2A]"
                      >
                        Reject
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs uppercase tracking-wide text-[#8A857A]">
                      {status === "approved" ? "Approved" : "Rejected"}{" "}
                      {date(c.reviewed_at)}
                    </p>
                    <p>{c.review_note ?? "No note"}</p>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
