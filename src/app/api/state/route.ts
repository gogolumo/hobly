import { cookies } from "next/headers";
import { transact } from "@/lib/store";
import { currentUser, snapshot } from "@/lib/service";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const token = (await cookies()).get("hobly_session")?.value;
    const state = await transact((db) => snapshot(db, currentUser(db, token)));
    return Response.json(state, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 503 });
  }
}
