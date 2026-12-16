"use client";

import { startTransition, useActionState } from "react";
import { saveListing, type SaveState } from "./actions";

type Listing = {
  id: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  address: string | null;
  hours: string | null;
  premise_type: string | null;
};

const PREMISES = [
  ["", "Not set"],
  ["shopfront", "Shopfront: customers come to us"],
  ["home-based", "Home-based: by appointment"],
  ["mobile", "Mobile: we come to you"],
  ["online", "Online only"],
] as const;

export function ListingForm({ listing }: { listing: Listing }) {
  const [state, save, pending] = useActionState<SaveState, FormData>(
    saveListing,
    null,
  );
  const input = "mt-1 w-full rounded-md border border-[#8A857A] px-3 py-2";

  return (
    <form
      onSubmit={(e) => {
        // Submitted by hand so the form keeps what was typed.
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => save(formData));
      }}
      className="space-y-4 rounded-xl border border-[#8A857A]/30 bg-white p-6"
    >
      <input type="hidden" name="id" value={listing.id} />

      <label className="block text-sm">
        About the business
        <textarea
          name="description"
          rows={4}
          maxLength={1000}
          defaultValue={listing.description ?? ""}
          placeholder="What you do, who you do it for, and what makes you worth calling"
          className={input}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          Phone
          <input
            name="phone"
            type="tel"
            maxLength={30}
            defaultValue={listing.phone ?? ""}
            className={input}
          />
        </label>
        <label className="block text-sm">
          Email
          <input
            name="email"
            type="email"
            maxLength={200}
            defaultValue={listing.email ?? ""}
            className={input}
          />
        </label>
        <label className="block text-sm">
          Street address (leave blank if home-based)
          <input
            name="address"
            maxLength={200}
            defaultValue={listing.address ?? ""}
            className={input}
          />
        </label>
        <label className="block text-sm">
          Opening hours
          <input
            name="hours"
            maxLength={200}
            defaultValue={listing.hours ?? ""}
            placeholder="Mon-Fri 7am-5pm"
            className={input}
          />
        </label>
        <label className="block text-sm">
          How customers find you
          <select
            name="premise_type"
            defaultValue={listing.premise_type ?? ""}
            className={`${input} bg-white`}
          >
            {PREMISES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Website
          <input
            name="website"
            type="url"
            maxLength={300}
            defaultValue={listing.website ?? ""}
            placeholder="https://"
            className={input}
          />
        </label>
        <label className="block text-sm">
          Facebook page
          <input
            name="facebook_url"
            type="url"
            maxLength={300}
            defaultValue={listing.facebook_url ?? ""}
            placeholder="https://facebook.com/..."
            className={input}
          />
        </label>
        <label className="block text-sm">
          Instagram
          <input
            name="instagram_url"
            type="url"
            maxLength={300}
            defaultValue={listing.instagram_url ?? ""}
            placeholder="https://instagram.com/..."
            className={input}
          />
        </label>
      </div>

      {state && (
        <p
          className={`text-sm ${state.ok ? "text-[#3F6E6B]" : "text-[#9C4A2A]"}`}
        >
          {state.message}
        </p>
      )}

      <button
        disabled={pending}
        className="rounded-md bg-[#1A3A5C] px-5 py-2 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
