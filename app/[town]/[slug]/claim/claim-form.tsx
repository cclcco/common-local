"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { submitClaim, type ClaimState } from "./actions";

const ROLES = [
  ["owner", "I own it"],
  ["manager", "I manage it"],
  ["authorised", "The owner asked me to look after the listing"],
] as const;

type Tier = { id: number; name: string; description: string | null };

export function ClaimForm({
  businessId,
  tiers,
}: {
  businessId: string;
  tiers: Tier[];
}) {
  const [state, send, pending] = useActionState<ClaimState, FormData>(
    submitClaim,
    null,
  );

  if (state?.ok) {
    return (
      <div className="space-y-3 rounded-xl bg-[#3F6E6B]/15 p-6">
        <p>{state.message}</p>
        <Link
          href="/account"
          className="inline-block rounded-md bg-[#1A3A5C] px-4 py-2 text-white"
        >
          Go to your account
        </Link>
      </div>
    );
  }

  const input = "mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2";

  return (
    <form
      onSubmit={(e) => {
        // Submitted by hand so answers stay if something needs fixing.
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => send(formData));
      }}
      className="space-y-5 rounded-xl border border-[#8A857A]/30 bg-white p-6"
    >
      <input type="hidden" name="business_id" value={businessId} />

      <label className="block text-sm">
        Your name
        <input
          name="contact_name"
          required
          maxLength={100}
          autoComplete="name"
          className={input}
        />
      </label>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm">
          How are you connected to the business?
        </legend>
        {ROLES.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name="role" value={value} required />
            {label}
          </label>
        ))}
      </fieldset>

      <label className="block text-sm">
        Best phone number to reach you
        <input
          name="contact_phone"
          type="tel"
          required
          maxLength={30}
          autoComplete="tel"
          className={input}
        />
      </label>

      <label className="block text-sm">
        ABN (optional, speeds things up)
        <input
          name="abn"
          inputMode="numeric"
          maxLength={14}
          className={input}
        />
      </label>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm">How local is the business?</legend>
        {tiers.map((t) => (
          <label key={t.id} className="flex items-start gap-2">
            <input
              type="radio"
              name="requested_tier"
              value={t.id}
              className="mt-1"
            />
            <span>
              <strong>{t.name}</strong>
              {t.description && (
                <span className="block text-sm text-[#8A857A]">
                  {t.description}
                </span>
              )}
            </span>
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input type="radio" name="requested_tier" value="" defaultChecked />
          Not sure
        </label>
      </fieldset>

      <label className="block text-sm">
        Anything that helps us check (optional)
        <textarea
          name="evidence"
          rows={3}
          maxLength={1000}
          placeholder="A website, Facebook page, or how long you've been trading"
          className={input}
        />
      </label>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="confirm"
          value="yes"
          required
          className="mt-1"
        />
        I own or manage this business, or the owner has asked me to look after
        this listing.
      </label>

      {state && !state.ok && (
        <p className="text-sm text-[#9C4A2A]">{state.message}</p>
      )}

      <button
        disabled={pending}
        className="rounded-md bg-[#1A3A5C] px-5 py-2 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Sending..." : "Send claim"}
      </button>
    </form>
  );
}
