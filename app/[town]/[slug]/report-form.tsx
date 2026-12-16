"use client";

import { startTransition, useActionState } from "react";
import { reportListing, type ReportState } from "./actions";

const OPTIONS = [
  ["phone_dead", "The phone number doesn't work"],
  ["closed", "The business has closed"],
  ["wrong_details", "Some details are wrong"],
  ["duplicate", "It's listed twice"],
  ["other", "Something else"],
] as const;

export function ReportForm({
  businessId,
  defaultReason,
  open = false,
}: {
  businessId: string;
  defaultReason?: string;
  open?: boolean;
}) {
  const [state, send, pending] = useActionState<ReportState, FormData>(
    reportListing,
    null,
  );

  if (state?.ok) {
    return (
      <p id="report" className="rounded-xl bg-[#3F6E6B]/15 p-5">
        {state.message}
      </p>
    );
  }

  return (
    <details
      id="report"
      open={open}
      className="rounded-xl border border-[#8A857A]/30 bg-white p-5"
    >
      <summary className="cursor-pointer font-medium">
        Something wrong with this listing? Tell us
      </summary>

      <form
        onSubmit={(e) => {
          // Submitted by hand so the choices stay if something goes wrong.
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          startTransition(() => send(formData));
        }}
        className="mt-4 space-y-4"
      >
        <input type="hidden" name="business_id" value={businessId} />

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm text-[#8A857A]">
            What&apos;s wrong?
          </legend>
          {OPTIONS.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="reason"
                value={value}
                defaultChecked={value === defaultReason}
                required
              />
              {label}
            </label>
          ))}
        </fieldset>

        <label className="block text-sm">
          Anything else we should know? (optional, unless you picked Something
          else)
          <textarea
            name="note"
            maxLength={500}
            rows={3}
            className="mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2"
          />
        </label>

        {/* Honeypot: hidden from people, filled in by bots. */}
        <div aria-hidden="true" className="hidden">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {state && !state.ok && (
          <p className="text-sm text-[#9C4A2A]">{state.message}</p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            disabled={pending}
            className="rounded-md bg-[#1A3A5C] px-5 py-2 font-medium text-white disabled:opacity-50"
          >
            {pending ? "Sending..." : "Send"}
          </button>
          <p className="text-xs text-[#8A857A]">
            No account needed. We don&apos;t ask for your name or email.
          </p>
        </div>
      </form>
    </details>
  );
}
