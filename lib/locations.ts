// Places as people write them: "Paraburdoo, WA, Australia · South Hedland, WA, Australia",
// "Karratha; Newman", "Port Hedland WA 6721". Returns clean names, no repeats.
export function splitPlaces(value: string | null | undefined): string[] {
  const strip = (place: string) =>
    place
      .replace(/,?\s*Western Australia(\s+\d{4})?$/i, "")
      .replace(/,?\s*Australia$/i, "")
      .replace(/,?\s*WA(\s+\d{4})?$/i, "")
      .replace(/\s+\d{4}$/, "")
      .replace(/\s+/g, " ")
      .trim();
  // "karratha" -> "Karratha". Anything with capitals is kept as typed.
  const tidy = (place: string) =>
    place === place.toLowerCase() ? place.replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : place;

  const seen = new Set<string>();
  const places: string[] = [];
  for (const piece of (value ?? "").split(/\s*[·•;|\n]\s*/)) {
    for (const part of strip(piece).split(",")) {
      const place = tidy(strip(part));
      if (place && !seen.has(place.toLowerCase())) {
        seen.add(place.toLowerCase());
        places.push(place);
      }
    }
  }
  return places;
}

// "South Hedland", "South Hedland and Wedgefield", "Port Hedland, South Hedland and Wedgefield".
export function joinPlaces(places: string[]) {
  if (places.length <= 1) return places[0] ?? "";
  return `${places.slice(0, -1).join(", ")} and ${places[places.length - 1]}`;
}

// "Also in 1 other town", "Also in 7 other towns".
export function alsoIn(count: number) {
  return count > 0 ? `Also in ${count} other ${count === 1 ? "town" : "towns"}` : null;
}

// What the directory card shows: "South Hedland and Wedgefield · Also in 7 other towns".
export function placeLine(b: { suburb: string | null; other_suburbs?: string[] | null; other_locations?: string[] | null }) {
  const local = joinPlaces([b.suburb, ...(b.other_suburbs ?? [])].filter((p): p is string => Boolean(p)));
  return [local, alsoIn(b.other_locations?.length ?? 0)].filter(Boolean).join(" · ");
}
