import Papa from "papaparse";
import { splitPlaces } from "@/lib/locations";

// The columns of the Common Local listing capture sheet, in order.
export const CSV_HEADERS = [
  "name",
  "legal_name",
  "category",
  "suburb",
  "other_suburbs",
  "other_locations",
  "address",
  "phone",
  "email",
  "website",
  "facebook_url",
  "instagram_url",
  "abn",
  "premise_type",
  "description",
  "hours",
  "source_detail",
  "source_url",
  "date_seen",
] as const;

export const REQUIRED_HEADERS = ["name", "category", "suburb", "source_detail", "date_seen"];
export const PREMISE_TYPES = ["shopfront", "home-based", "mobile", "online"];

type Header = (typeof CSV_HEADERS)[number];
export type CsvRow = Partial<Record<Header, string>>;

// Lookups from the database, keyed by lower-case name.
export type Lookups = {
  categories: Map<string, string>; // name -> category id
  suburbs: Map<string, { suburb: string; postcodeId: string }>;
};

// A row that passed every check, ready to insert into businesses.
export type CleanListing = {
  name: string;
  legal_name: string | null;
  category_id: string;
  suburb: string;
  postcode_id: string;
  other_suburbs: string[];
  other_locations: string[];
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  abn: string | null;
  premise_type: string | null;
  description: string | null;
  hours: string | null;
  source_detail: string;
  source_url: string | null;
  last_checked_at: string;
};

export function parseCsv(text: string) {
  const result = Papa.parse<CsvRow>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  const headers = result.meta.fields ?? [];
  return {
    rows: result.data,
    missing: REQUIRED_HEADERS.filter((h) => !headers.includes(h)),
    parseErrors: result.errors.map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`),
  };
}

export function normalisePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("61") && digits.length === 11) digits = "0" + digits.slice(2);
  return digits;
}

// Used to spot duplicates: "Test Cakes Co" and "Test Cakes Company Pty Ltd" both become "test cakes".
export function normaliseName(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(pty|ltd|limited|co|company|the)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ATO checksum: subtract 1 from the first digit, apply the weights, the total must divide by 89.
export function isValidAbn(abn: string) {
  if (!/^\d{11}$/.test(abn)) return false;
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const digits = abn.split("").map(Number);
  digits[0] -= 1;
  return digits.reduce((sum, d, i) => sum + d * weights[i], 0) % 89 === 0;
}

// Accepts 2026-12-05 or 5/12/2026. Returns YYYY-MM-DD, or null if it isn't a real date.
export function parseDate(value: string): string | null {
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const au = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : au
      ? [Number(au[3]), Number(au[2]), Number(au[1])]
      : null;
  if (!parts) return null;

  const [y, m, d] = parts;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

const URL_FIELDS: [Header, string][] = [
  ["website", "Website"],
  ["facebook_url", "Facebook link"],
  ["instagram_url", "Instagram link"],
  ["source_url", "Source link"],
];

// Checks one row. Returns every problem found, or a clean listing.
export function validateRow(
  row: CsvRow,
  lookups: Lookups
): { errors: string[]; listing: CleanListing | null } {
  const errors: string[] = [];
  const get = (key: Header) => (row[key] ?? "").trim();
  const optional = (key: Header) => get(key) || null;

  const name = get("name");
  if (!name) errors.push("Name is missing");
  else if (name.length > 120) errors.push("Name is longer than 120 characters");

  // name is the trading name. legal_name is only kept when it's different.
  const legalName = get("legal_name");
  if (legalName.length > 160) errors.push("Legal name is longer than 160 characters");

  const category = get("category");
  const categoryId = lookups.categories.get(category.toLowerCase());
  if (!category) errors.push("Category is missing");
  else if (!categoryId) errors.push(`Category "${category}" isn't on the list`);

  // suburb can be one place, or a pasted list like "Karratha, WA, Australia · South Hedland, WA, Australia".
  // The first Port Hedland suburb is the main one. Every other place is sorted into
  // other_suburbs (in Port Hedland) or other_locations (anywhere else), whichever column it came from.
  const suburbText = get("suburb");
  const inTown = (place: string) => lookups.suburbs.get(place.toLowerCase());
  const suburbPlaces = splitPlaces(suburbText);
  const suburb = suburbPlaces.map(inTown).find((s) => s !== undefined);
  if (!suburbText) errors.push("Suburb is missing");
  else if (!suburb) {
    errors.push(
      suburbPlaces.length > 1
        ? `None of the places in suburb ("${suburbPlaces.join(", ")}") are in Port Hedland`
        : `Suburb "${suburbText}" isn't in Port Hedland`
    );
  }

  const otherSuburbs: string[] = [];
  const otherLocations: string[] = [];
  const allPlaces = [...suburbPlaces, ...splitPlaces(get("other_suburbs")), ...splitPlaces(get("other_locations"))];
  for (const place of allPlaces) {
    const local = inTown(place);
    if (local) {
      if (local.suburb !== suburb?.suburb && !otherSuburbs.includes(local.suburb)) otherSuburbs.push(local.suburb);
    } else if (!otherLocations.some((p) => p.toLowerCase() === place.toLowerCase())) {
      otherLocations.push(place);
    }
  }
  if (otherLocations.length > 30) errors.push(`${otherLocations.length} other locations. The most is 30`);
  const longPlace = otherLocations.find((p) => p.length > 60);
  if (longPlace) errors.push(`Location "${longPlace.slice(0, 30)}..." is longer than 60 characters`);

  const phone = get("phone");
  if (phone) {
    const digits = normalisePhone(phone);
    if (digits.length < 6 || digits.length > 10) {
      errors.push(`Phone "${phone}" doesn't look like an Australian number`);
    }
  }

  const email = get("email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push(`Email "${email}" isn't a valid email address`);
  }

  for (const [key, label] of URL_FIELDS) {
    const value = get(key);
    if (value && !/^https?:\/\/\S+$/i.test(value)) {
      errors.push(`${label} "${value}" must start with https://`);
    }
  }

  const abnText = get("abn");
  const abn = abnText.replace(/\s/g, "");
  if (abnText && !isValidAbn(abn)) errors.push(`ABN "${abnText}" isn't a valid ABN`);

  const premise = get("premise_type").toLowerCase();
  if (premise && !PREMISE_TYPES.includes(premise)) {
    errors.push(`Premise type "${get("premise_type")}" isn't on the list`);
  }

  if (get("description").length > 1000) {
    errors.push("Description is longer than 1000 characters");
  }

  const sourceDetail = get("source_detail");
  if (!sourceDetail) errors.push("Source detail (the Facebook group) is missing");

  const dateText = get("date_seen");
  const dateSeen = dateText ? parseDate(dateText) : null;
  if (!dateText) errors.push("Date seen is missing");
  else if (!dateSeen) errors.push(`Date seen "${dateText}" isn't a real date (use YYYY-MM-DD)`);
  else if (dateSeen > new Date().toISOString().slice(0, 10)) {
    errors.push(`Date seen "${dateText}" is in the future`);
  }

  if (errors.length > 0 || !categoryId || !suburb || !dateSeen) {
    return { errors, listing: null };
  }

  return {
    errors,
    listing: {
      name,
      legal_name: legalName && normaliseName(legalName) !== normaliseName(name) ? legalName : null,
      category_id: categoryId,
      suburb: suburb.suburb,
      postcode_id: suburb.postcodeId,
      other_suburbs: otherSuburbs,
      other_locations: otherLocations,
      address: optional("address"),
      phone: optional("phone"),
      email: optional("email"),
      website: optional("website"),
      facebook_url: optional("facebook_url"),
      instagram_url: optional("instagram_url"),
      abn: abnText ? abn : null,
      premise_type: premise || null,
      description: optional("description"),
      hours: optional("hours"),
      source_detail: sourceDetail,
      source_url: optional("source_url"),
      last_checked_at: dateSeen,
    },
  };
}

// URL-safe slug: "Café Ole & Co" -> "cafe-ole-and-co".
export function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "listing"
  );
}

export type PreviewRow = {
  line: number; // the row number in the spreadsheet (the header is row 1)
  name: string;
  // new: imported. duplicate: imported and flagged for review.
  // skip: not imported (already in the directory, or repeated in this file). error: not imported.
  status: "new" | "duplicate" | "skip" | "error";
  messages: string[];
};

export type ExistingListing = {
  id: string;
  name: string;
  legal_name?: string | null;
  slug: string;
  phone: string | null;
  abn: string | null;
};

export type PlannedInsert = {
  line: number;
  listing: CleanListing & { slug: string; possible_duplicate_of: string | null };
};

// Decides what happens to every row. Pure: no database calls, so it can be tested on its own.
export function planImport(rows: CsvRow[], lookups: Lookups, existing: ExistingListing[]) {
  const key = (name: string, phone: string | null) =>
    `${normaliseName(name)}|${phone ? normalisePhone(phone) : ""}`;

  const exact = new Set<string>();
  const byPhone = new Map<string, ExistingListing>();
  const byAbn = new Map<string, ExistingListing>();
  const byName = new Map<string, ExistingListing>();
  const slugs = new Set<string>();
  for (const b of existing) {
    exact.add(key(b.name, b.phone));
    if (b.phone) byPhone.set(normalisePhone(b.phone), b);
    if (b.abn) byAbn.set(b.abn, b);
    byName.set(normaliseName(b.name), b);
    if (b.legal_name) byName.set(normaliseName(b.legal_name), b);
    slugs.add(b.slug);
  }

  const nameInFile = new Map<string, number>();
  const phoneInFile = new Map<string, number>();
  const preview: PreviewRow[] = [];
  const inserts: PlannedInsert[] = [];

  rows.forEach((row, i) => {
    const line = i + 2;
    const { errors, listing } = validateRow(row, lookups);
    if (!listing) {
      preview.push({ line, name: (row.name ?? "").trim() || "(no name)", status: "error", messages: errors });
      return;
    }

    const name = normaliseName(listing.name);
    const phone = listing.phone ? normalisePhone(listing.phone) : null;

    // Repeated in this file: keep the first one.
    const repeat = [
      nameInFile.has(name) ? `Same name as row ${nameInFile.get(name)} in this file` : null,
      phone && phoneInFile.has(phone) ? `Same phone as row ${phoneInFile.get(phone)} in this file` : null,
    ].filter((m): m is string => m !== null);
    if (!nameInFile.has(name)) nameInFile.set(name, line);
    if (phone && !phoneInFile.has(phone)) phoneInFile.set(phone, line);
    if (repeat.length > 0) {
      preview.push({ line, name: listing.name, status: "skip", messages: repeat });
      return;
    }

    // Same name and phone as a listing already in the directory: nothing new to add.
    if (exact.has(key(listing.name, listing.phone))) {
      preview.push({ line, name: listing.name, status: "skip", messages: ["Already in the directory"] });
      return;
    }

    // Partial match: import it, flagged so it shows under "Possible duplicates".
    const messages: string[] = [];
    const phoneMatch = phone ? byPhone.get(phone) : undefined;
    const abnMatch = listing.abn ? byAbn.get(listing.abn) : undefined;
    // Either name of the new row against either name of existing listings.
    const nameMatch =
      byName.get(name) ?? (listing.legal_name ? byName.get(normaliseName(listing.legal_name)) : undefined);
    if (phoneMatch) messages.push(`Same phone as "${phoneMatch.name}"`);
    if (abnMatch) messages.push(`Same ABN as "${abnMatch.name}"`);
    if (nameMatch) messages.push(`Similar name to "${nameMatch.name}"`);
    const duplicateOf = phoneMatch ?? abnMatch ?? nameMatch;

    let slug = slugify(listing.name);
    for (let n = 2; slugs.has(slug); n++) slug = `${slugify(listing.name)}-${n}`;
    slugs.add(slug);

    preview.push({ line, name: listing.name, status: duplicateOf ? "duplicate" : "new", messages });
    inserts.push({ line, listing: { ...listing, slug, possible_duplicate_of: duplicateOf?.id ?? null } });
  });

  return { preview, inserts };
}
