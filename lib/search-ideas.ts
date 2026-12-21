// The "Try:" links under the landing page search. One set shows per visit and they rotate while the page is open.
// Each idea opens either a search (q) or a category. Only list ideas that return listings.
export type SearchIdea = { label: string; q?: string; category?: string };

export const SEARCH_IDEA_SETS: SearchIdea[][] = [
  [
    { label: "mechanic", q: "mechanic" },
    { label: "cakes", q: "cakes" },
    { label: "earthworks", q: "earthworks" },
    { label: "hair", q: "hair" },
  ],
  [
    { label: "coffee", category: "cafe" },
    { label: "electricians", category: "electrician" },
    { label: "plumbers", q: "plumb" },
    { label: "GP", category: "health" },
  ],
  [
    { label: "food", category: "food-drink" },
    { label: "tradies", category: "trades" },
    { label: "clubs", category: "community-group" },
    { label: "gifts", category: "retail" },
  ],
];
