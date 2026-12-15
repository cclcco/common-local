import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// The town for a URL like /port-hedland, or null if it doesn't exist or isn't live yet.
// cache() means the layout and the page share one database call per request.
export const getLiveTown = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("towns")
    .select("id, name, slug")
    .eq("slug", slug)
    .eq("is_live", true)
    .maybeSingle();
  return data;
});
