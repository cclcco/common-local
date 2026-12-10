"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import type { PreviewRow } from "@/lib/import/listing-csv";
import { importListings, type ImportState } from "./actions";

const STATUS = {
  new: { label: "New", className: "bg-[#3F6E6B]/15 text-[#3F6E6B]" },
  duplicate: {
    label: "Possible duplicate",
    className: "bg-[#EB9C26]/20 text-[#9C4A2A]",
  },
  skip: { label: "Skipped", className: "bg-[#8A857A]/20 text-[#1D2A31]" },
  error: { label: "Error", className: "bg-[#9C4A2A]/15 text-[#9C4A2A]" },
} as const;

export function ImportForm() {
  const [state, run, pending] = useActionState<ImportState, FormData>(
    importListings,
    null,
  );
  const rows = state?.rows ?? [];
  const count = (status: PreviewRow["status"]) =>
    rows.filter((r) => r.status === status).length;
  const toImport = count("new") + count("duplicate");
  const imported = state?.imported ?? null;

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          // Submitted by hand so the chosen file stays selected between Check and Import.
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const formData = new FormData(e.currentTarget, submitter);
          startTransition(() => run(formData));
        }}
        className="flex flex-wrap items-center gap-3 rounded-xl border border-[#8A857A]/30 bg-white p-4"
      >
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="text-sm"
        />
        <button
          name="intent"
          value="check"
          disabled={pending}
          className="rounded-md border border-[#1A3A5C] px-4 py-2 text-sm font-medium text-[#1A3A5C] disabled:opacity-50"
        >
          {pending ? "Working..." : "Check file"}
        </button>
        {rows.length > 0 && toImport > 0 && imported === null && (
          <button
            name="intent"
            value="import"
            disabled={pending}
            className="rounded-md bg-[#1A3A5C] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Import {toImport} {toImport === 1 ? "listing" : "listings"} as Draft
          </button>
        )}
      </form>

      {imported !== null && (
        <p className="rounded-md bg-[#3F6E6B]/15 px-4 py-3 text-sm text-[#1D2A31]">
          Imported {imported} {imported === 1 ? "listing" : "listings"} as
          Draft.{" "}
          <Link href="/admin?filter=draft" className="font-medium underline">
            Review drafts
          </Link>
        </p>
      )}

      {state?.fileErrors.map((message) => (
        <p
          key={message}
          className="rounded-md bg-[#9C4A2A]/10 px-4 py-3 text-sm text-[#9C4A2A]"
        >
          {message}
        </p>
      ))}
      {state?.warnings.map((message) => (
        <p key={message} className="text-sm text-[#8A857A]">
          {message}
        </p>
      ))}

      {rows.length > 0 && (
        <>
          <p className="text-sm">
            <strong>{state?.fileName}</strong>: {rows.length} rows.{" "}
            {count("new")} new, {count("duplicate")} possible duplicates,{" "}
            {count("skip")} skipped, {count("error")} with errors.
            {imported === null && " Nothing has been saved yet."}
          </p>

          <div className="overflow-x-auto rounded-xl border border-[#8A857A]/30 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#8A857A]/30 text-xs uppercase tracking-wide text-[#8A857A]">
                <tr>
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.line}
                    className="border-b border-[#8A857A]/15 align-top last:border-0"
                  >
                    <td className="px-4 py-3 text-[#8A857A]">{row.line}</td>
                    <td className="px-4 py-3 font-medium">{row.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[row.status].className}`}
                      >
                        {STATUS[row.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {row.messages.map((m) => (
                        <div key={m}>{m}</div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
