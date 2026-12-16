import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLiveTown } from "@/lib/towns";

export default async function TownLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ town: string }>;
}) {
  const { town: slug } = await params;
  const town = await getLiveTown(slug);
  if (!town) notFound(); // unknown town, or not live yet

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <div className="min-h-screen bg-[#F1EBDE] text-[#1D2A31]">
      <header className="border-b border-[#8A857A]/30 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href={`/${town.slug}`}
            className="text-lg font-bold text-[#1A3A5C]"
          >
            Common Local
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href={`/${town.slug}`}>Directory</Link>
            {signedIn ? (
              <Link
                href="/account"
                className="rounded-md border border-[#1D2A31]/40 px-3 py-1.5"
              >
                Your account
              </Link>
            ) : (
              <Link
                href={`/login?next=/${town.slug}`}
                className="rounded-md border border-[#1D2A31]/40 px-3 py-1.5"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>

      <footer className="mx-auto max-w-6xl px-6 pb-10 text-sm text-[#8A857A]">
        Common Local {town.name}. Word of mouth, all in one place.
      </footer>
    </div>
  );
}
