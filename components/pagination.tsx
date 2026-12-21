import Link from "next/link";

// Which page numbers to show: always the first and last, plus the pages around the current one.
// 12 pages, on page 6: 1 … 5 6 7 … 12
export function pageNumbers(page: number, totalPages: number): (number | "gap")[] {
  const keep = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((n) => keep.add(n));
  const pages = [...keep].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);

  const out: (number | "gap")[] = [];
  pages.forEach((n, i) => {
    const prev = pages[i - 1];
    if (prev !== undefined && n - prev === 2) out.push(prev + 1); // fill a gap of one page
    else if (prev !== undefined && n - prev > 2) out.push("gap");
    out.push(n);
  });
  return out;
}

const box = "inline-flex min-w-9 items-center justify-center rounded-md border px-3 py-1";

export function Pagination({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-2 text-sm">
      {page > 1 && (
        <Link href={href(page - 1)} className={`${box} border-[#8A857A]/50 bg-white`}>
          Previous
        </Link>
      )}
      {pageNumbers(page, totalPages).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-[#8A857A]" aria-hidden="true">
            …
          </span>
        ) : n === page ? (
          <span key={n} aria-current="page" className={`${box} border-[#1A3A5C] bg-[#1A3A5C] font-semibold text-white`}>
            {n}
          </span>
        ) : (
          <Link key={n} href={href(n)} aria-label={`Page ${n}`} className={`${box} border-[#8A857A]/50 bg-white`}>
            {n}
          </Link>
        )
      )}
      {page < totalPages && (
        <Link href={href(page + 1)} className={`${box} border-[#8A857A]/50 bg-white`}>
          Next
        </Link>
      )}
    </nav>
  );
}
