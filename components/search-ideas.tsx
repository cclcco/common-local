"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SEARCH_IDEA_SETS, type SearchIdea } from "@/lib/search-ideas";

const ROTATE_EVERY_MS = 8000;
const VISIT_KEY = "cl-search-ideas";

export function SearchIdeas({ directory }: { directory: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);

  // Each visit starts on the next set.
  useEffect(() => {
    let start = 0;
    try {
      const last = Number(window.localStorage.getItem(VISIT_KEY));
      start = Number.isFinite(last) ? (last + 1) % SEARCH_IDEA_SETS.length : 0;
      window.localStorage.setItem(VISIT_KEY, String(start));
    } catch {
      // Storage blocked (private mode): stay on the first set.
    }
    const t = window.setTimeout(() => setIndex(start), 0);
    return () => window.clearTimeout(t);
  }, []);

  // While the page is open, move to the next set. Stops on hover or keyboard focus,
  // and never runs for people who ask for reduced motion.
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let swap: number | undefined;
    const timer = window.setInterval(() => {
      setVisible(false);
      swap = window.setTimeout(() => {
        setIndex((i) => (i + 1) % SEARCH_IDEA_SETS.length);
        setVisible(true);
      }, 250);
    }, ROTATE_EVERY_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(swap);
    };
  }, [paused]);

  const link = (idea: SearchIdea) => {
    const sp = new URLSearchParams();
    if (idea.q) sp.set("q", idea.q);
    if (idea.category) sp.set("category", idea.category);
    return `${directory}?${sp.toString()}`;
  };

  return (
    <p
      className="text-sm text-white/70"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      Try:{" "}
      <span className={`transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
        {SEARCH_IDEA_SETS[index].map((idea, i) => (
          <span key={idea.label}>
            {i > 0 && ", "}
            <Link href={link(idea)} className="underline">
              {idea.label}
            </Link>
          </span>
        ))}
      </span>
    </p>
  );
}
