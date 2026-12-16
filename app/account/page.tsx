import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

const CLAIM_STATUS: Record<string, string> = {
  pending: "Waiting for review",
  approved: "Approved",
  rejected: "Not approved",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  if (!user) redirect("/login?next=/account");

  const [{ data: profile }, { data: myClaims }, { data: myListings }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("role, display_name")
        .eq("id", user.sub)
        .single(),
      supabase
        .from("claims")
        .select("id, status, created_at, businesses(name, slug, towns(slug))")
        .eq("user_id", user.sub)
        .order("created_at", { ascending: false }),
      supabase
        .from("businesses")
        .select("id, name, suburb, status")
        .eq("owner_id", user.sub)
        .order("name"),
    ]);

  return (
    <main className="min-h-screen bg-[#F1EBDE] p-6 text-[#1D2A31]">
      <div className="mx-auto max-w-xl space-y-4 rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Your account</h1>
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-[#8A857A]">Email</dt>
            <dd>{String(user.email ?? "")}</dd>
          </div>
          <div>
            <dt className="text-[#8A857A]">Account type</dt>
            <dd className="capitalize">{profile?.role ?? "resident"}</dd>
          </div>
        </dl>

        {(myListings ?? []).length > 0 && (
          <section className="space-y-2">
            <h2 className="font-semibold">Your listings</h2>
            <ul className="divide-y divide-[#8A857A]/20 text-sm">
              {(myListings ?? []).map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <span>
                    {l.name}
                    {l.suburb && (
                      <span className="text-[#8A857A]"> · {l.suburb}</span>
                    )}
                  </span>
                  <Link
                    href={`/account/listings/${l.id}`}
                    className="rounded-md bg-[#1A3A5C] px-3 py-1 text-white"
                  >
                    Manage
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-2">
          <h2 className="font-semibold">Your claims</h2>
          {(myClaims ?? []).length === 0 ? (
            <p className="text-sm text-[#8A857A]">
              None yet. To manage a listing, open it and choose Claim this
              listing.
            </p>
          ) : (
            <ul className="divide-y divide-[#8A857A]/20 text-sm">
              {(myClaims ?? []).map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  {c.businesses?.towns ? (
                    <Link
                      href={`/${c.businesses.towns.slug}/${c.businesses.slug}`}
                      className="underline"
                    >
                      {c.businesses.name}
                    </Link>
                  ) : (
                    <span>{c.businesses?.name ?? "Listing"}</span>
                  )}
                  <span className="text-[#8A857A]">
                    {CLAIM_STATUS[c.status] ?? c.status} ·{" "}
                    {new Date(c.created_at).toLocaleDateString("en-AU")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap gap-3 text-sm">
          <Link
            href="/port-hedland"
            className="rounded-md bg-[#1A3A5C] px-4 py-2 text-white"
          >
            Browse Port Hedland
          </Link>
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-md border border-[#1A3A5C] px-4 py-2"
            >
              Admin
            </Link>
          )}
          <form action={signOut}>
            <button className="rounded-md border border-[#8A857A]/50 px-4 py-2">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
