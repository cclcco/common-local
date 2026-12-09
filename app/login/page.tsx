import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="grid min-h-screen place-items-center bg-[#F1EBDE] p-6">
      <form
        action={signIn}
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-semibold text-[#1D2A31]">Sign in</h1>

        {error && (
          <p className="text-sm text-[#9C4A2A]">Email or password is wrong.</p>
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

        <button className="w-full rounded-md bg-[#1A3A5C] px-4 py-2 font-medium text-white">
          Sign in
        </button>
      </form>
    </main>
  );
}
