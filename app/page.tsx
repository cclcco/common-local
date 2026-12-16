import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ComingSoon from "./coming-soon";

export const metadata: Metadata = {
  title: "Common Local | When you need to ask around",
  description:
    "A community-first local directory, helping residents, visitors and businesses find and connect with one another.",
};

// First week in town: each one opens the directory on the right category.
const NEW_IN_TOWN = [
  ["Find a GP and a dentist", "health", "Health"],
  ["A mechanic who takes small jobs", "mechanic", "Automotive"],
  ["Where locals get their coffee", "cafe", "Food"],
  ["A sparky or a tradie for the house", "trades", "Trades"],
  ["Join a club or a community group", "community-group", "Community"],
  ["A haircut without the drive", "hair-beauty", "Hair & beauty"],
] as const;

export default async function HomePage() {
  const supabase = await createClient();

  // No live town yet (production before launch): keep the coming soon page.
  const { data: town } = await supabase
    .from("towns")
    .select("id, name, slug, state")
    .eq("is_live", true)
    .order("name")
    .limit(1)
    .maybeSingle();
  if (!town) return <ComingSoon />;

  const [{ count: listings }, { count: ownerApproved }, { data: auth }] =
    await Promise.all([
      supabase
        .from("businesses")
        .select("id", { count: "exact", head: true })
        .eq("town_id", town.id)
        .eq("status", "published"),
      supabase
        .from("businesses")
        .select("id", { count: "exact", head: true })
        .eq("town_id", town.id)
        .eq("status", "published")
        .eq("listing_type", "owner_approved"),
      supabase.auth.getClaims(),
    ]);
  const signedIn = Boolean(auth?.claims);
  const dir = `/${town.slug}`;

  return (
    <div className="min-h-screen bg-[#F1EBDE] text-[#1D2A31]">
      <header className="border-b border-[#8A857A]/30 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold text-[#1A3A5C]">
            Common Local
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href={dir}>Directory</Link>
            <Link
              href={signedIn ? "/account" : `/login?next=${dir}`}
              className="rounded-md border border-[#1D2A31]/40 px-3 py-1.5"
            >
              {signedIn ? "Your account" : "Sign in"}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-[#1A3A5C] text-white">
          <div className="mx-auto max-w-6xl space-y-6 px-6 py-16">
            <p className="text-sm font-semibold tracking-widest text-[#EB9C26] uppercase">
              {town.name}, {town.state}
            </p>
            <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">
              When you need to ask around.
            </h1>
            <p className="max-w-2xl text-lg text-white/80">
              Everyone knows someone, now you do too. Local trades, shops,
              services and groups, built and checked by people who live here.
            </p>

            <form
              action={dir}
              method="get"
              className="flex max-w-2xl flex-wrap gap-2"
            >
              <input
                name="q"
                placeholder="What do you need?"
                aria-label="Search the directory"
                className="min-w-60 flex-1 rounded-md px-4 py-3 text-[#1D2A31]"
              />
              <button className="rounded-md bg-[#EB9C26] px-6 py-3 font-semibold text-[#1D2A31]">
                Search
              </button>
            </form>
            <p className="text-sm text-white/70">
              Try:{" "}
              {["mechanic", "cakes", "earthworks", "hair"].map((term, i) => (
                <span key={term}>
                  {i > 0 && ", "}
                  <Link href={`${dir}?q=${term}`} className="underline">
                    {term}
                  </Link>
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* Three doors */}
        <section className="mx-auto grid max-w-6xl gap-4 px-6 py-10 md:grid-cols-3">
          {[
            {
              title: "I live here",
              body: "Find someone good for the job, and see who actually owns the business.",
              cta: "Browse the directory",
              href: dir,
            },
            {
              title: "I'm new in town",
              body: "The first-week list locals wish someone had given them.",
              cta: "Start here",
              href: "#new-in-town",
            },
            {
              title: "I run a business",
              body: "Find your listing, claim it free, and keep your details right.",
              cta: "Find your business",
              href: dir,
            },
          ].map((door) => (
            <Link
              key={door.title}
              href={door.href}
              className="flex flex-col gap-2 rounded-xl border border-[#8A857A]/30 bg-white p-6 hover:border-[#1A3A5C]"
            >
              <h2 className="text-xl font-bold">{door.title}</h2>
              <p className="text-[#8A857A]">{door.body}</p>
              <span className="mt-auto font-medium text-[#1A3A5C]">
                {door.cta} &gt;
              </span>
            </Link>
          ))}
        </section>

        {/* What you'll find */}
        <section className="mx-auto max-w-6xl space-y-4 px-6 py-6">
          <h2 className="text-2xl font-bold">What you&apos;ll find here</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href={dir}
              className="rounded-xl border border-[#8A857A]/30 bg-white p-6 hover:border-[#1A3A5C]"
            >
              <h3 className="text-lg font-semibold">Goods and services</h3>
              <p className="text-[#8A857A]">
                Local trades, shops and services, and who owns them.
              </p>
              <p className="mt-3 text-sm font-medium text-[#1A3A5C]">
                {listings ?? 0} businesses &gt;
              </p>
            </Link>
            <Link
              href={`${dir}?owner=1`}
              className="rounded-xl border border-[#8A857A]/30 bg-white p-6 hover:border-[#1A3A5C]"
            >
              <h3 className="text-lg font-semibold">◎ Owner approved</h3>
              <p className="text-[#8A857A]">
                Businesses whose owners have checked their details and shown how
                local they are.
              </p>
              <p className="mt-3 text-sm font-medium text-[#1A3A5C]">
                {ownerApproved ?? 0} owner approved &gt;
              </p>
            </Link>
          </div>
          <p className="text-sm text-[#8A857A]">
            Looking for work?{" "}
            <a
              href={`https://www.seek.com.au/jobs?where=${encodeURIComponent(`${town.name} WA`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              See {town.name} jobs on Seek ↗
            </a>
          </p>
        </section>

        {/* New in town */}
        <section id="new-in-town" className="mx-auto max-w-6xl px-6 py-10">
          <div className="grid gap-6 rounded-xl bg-white p-6 md:grid-cols-[1fr_2fr]">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">New to {town.name}?</h2>
              <p className="text-[#8A857A]">
                The first-week list. Each one opens the directory on the right
                kind of business.
              </p>
            </div>
            <ul className="divide-y divide-dashed divide-[#8A857A]/40">
              {NEW_IN_TOWN.map(([label, slug, tag]) => (
                <li key={slug}>
                  <Link
                    href={`${dir}?category=${slug}`}
                    className="flex items-center justify-between gap-4 py-3 hover:text-[#1A3A5C]"
                  >
                    <span>☐ {label}</span>
                    <span className="text-sm text-[#8A857A]">{tag} &gt;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Businesses */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#3F6E6B] p-8 text-white">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold">
                Run a business in {town.name}?
              </h2>
              <p className="text-white/80">
                You&apos;re probably already listed. Claim it free, check your
                details and get the ◎ halo.
              </p>
            </div>
            <Link
              href={dir}
              className="rounded-md bg-white px-5 py-3 font-semibold text-[#3F6E6B]"
            >
              Find your listing
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-6 pb-10 text-sm text-[#8A857A]">
        Common Local {town.name}. Word of mouth, all in one place.
      </footer>
    </div>
  );
}
