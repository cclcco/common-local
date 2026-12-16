"use client";

import { startTransition, useActionState } from "react";
import { sendSignInLink, type LinkState } from "./actions";

export function EmailLinkForm({ next }: { next: string }) {
  const [state, send, pending] = useActionState<LinkState, FormData>(
    sendSignInLink,
    null,
  );

  if (state?.ok) {
    return (
      <p className="rounded-md bg-[#3F6E6B]/15 p-4 text-sm">{state.message}</p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => send(formData));
      }}
      className="space-y-4"
    >
      <input type="hidden" name="next" value={next} />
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
      {state && !state.ok && (
        <p className="text-sm text-[#9C4A2A]">{state.message}</p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-md bg-[#1A3A5C] px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Sending..." : "Email me a sign-in link"}
      </button>
    </form>
  );
}
