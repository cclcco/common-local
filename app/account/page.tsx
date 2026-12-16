import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login?next=/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", claims.sub)
    .single();

  return (
    <main className="min-h-screen bg-[#F1EBDE] p-6 text-[#1D2A31]">
      <div className="mx-auto max-w-xl space-y-4 rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Your account</h1>
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-[#8A857A]">Email</dt>
            <dd>{String(claims.email ?? "")}</dd>
          </div>
          <div>
            <dt className="text-[#8A857A]">Account type</dt>
            <dd className="capitalize">{profile?.role ?? "resident"}</dd>
          </div>
        </dl>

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
