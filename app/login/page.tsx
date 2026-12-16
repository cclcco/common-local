import { safeNext } from "@/lib/safe-next";
import { signIn } from "./actions";
import { EmailLinkForm } from "./email-link-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <main className="grid min-h-screen place-items-center bg-[#F1EBDE] p-6">
      <div className="w-full max-w-sm space-y-4">
        <section className="space-y-4 rounded-xl bg-white p-8 shadow-sm">
          <div>
            <h1 className="text-2xl font-semibold text-[#1D2A31]">Sign in</h1>
            <p className="text-sm text-[#8A857A]">
              We&apos;ll email you a link. No password needed, and a new account
              is made the first time.
            </p>
          </div>
          {error === "link" && (
            <p className="text-sm text-[#9C4A2A]">
              That link has expired or was already used. Send yourself a new
              one.
            </p>
          )}
          <EmailLinkForm next={safeNext(next)} />
        </section>

        <details
          className="rounded-xl bg-white p-6 shadow-sm"
          open={error === "1"}
        >
          <summary className="cursor-pointer text-sm font-medium">
            Admin? Sign in with a password
          </summary>
          <form action={signIn} className="mt-4 space-y-4">
            {error === "1" && (
              <p className="text-sm text-[#9C4A2A]">
                Email or password is wrong.
              </p>
            )}
            <label className="block text-sm text-[#1D2A31]">
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2"
              />
            </label>
            <label className="block text-sm text-[#1D2A31]">
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2"
              />
            </label>
            <button className="w-full rounded-md border border-[#1A3A5C] px-4 py-2 font-medium text-[#1A3A5C]">
              Sign in
            </button>
          </form>
        </details>
      </div>
    </main>
  );
}
