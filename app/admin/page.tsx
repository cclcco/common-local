import { createClient } from "@/lib/supabase/server";

export default async function AdminHome() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("businesses")
    .select("*", { count: "exact", head: true });

  return (
    <div>
      <h1 className="text-2xl font-semibold">All listings</h1>
      <p className="mt-2">
        {count ?? 0} listings in the database. The table arrives in Step 4.
      </p>
    </div>
  );
}
