import { getDb } from "@/server/db";
import { isAdmin } from "@/server/admin-auth";
import { leadsToCsv, listLeads } from "@/server/modules/analytics/analytics";

/** GET /admin/export: every waitlist sign-up as CSV. Admin session required. */
export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in.", { status: 401 });

  const csv = leadsToCsv(await listLeads(getDb()));
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="boilerpass-waitlist-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
