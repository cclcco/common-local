import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  // Signed in?
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  // Admin?
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", claims.sub)
    .single();
  if (!profile || profile.role !== "admin") redirect("/");

  return (
    <div className="min-h-screen bg-[#F1EBDE] text-[#1D2A31]">
      <header className="flex items-center justify-between bg-[#1D2A31] px-6 py-3 text-[#F1EBDE]">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="font-semibold">
            Common Local · Admin
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin">All listings</Link>
            <Link href="/admin/import">Import</Link>
            <Link href="/admin/reports">Reports</Link>
            <Link href="/admin/claims">Claims</Link>
          </nav>
        </div>
        <form action={signOut} className="flex items-center gap-4 text-sm">
          <span>{profile.display_name}</span>
          <button className="rounded-md border border-[#F1EBDE]/40 px-3 py-1">
            Sign out
          </button>
        </form>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
