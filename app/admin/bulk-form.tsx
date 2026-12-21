"use client";

import { useActionState } from "react";
import { bulkUpdate, type BulkResult } from "./actions";

// The bulk action form. Shows what happened after each action, or why nothing did.
export function BulkForm({ children }: { children: React.ReactNode }) {
  const [result, formAction, pending] = useActionState<BulkResult, FormData>(bulkUpdate, null);

  return (
    <form action={formAction} className="space-y-3" aria-busy={pending}>
      <p role="status" aria-live="polite" className="min-h-5 text-sm">
        {pending ? (
          <span className="text-[#8A857A]">Saving…</span>
        ) : result ? (
          <span
            className={`rounded-md px-3 py-1 ${
              result.ok ? "bg-[#3F6E6B]/15 text-[#3F6E6B]" : "bg-[#EB9C26]/20 text-[#9C4A2A]"
            }`}
          >
            {result.message}
          </span>
        ) : null}
      </p>
      {children}
    </form>
  );
}
