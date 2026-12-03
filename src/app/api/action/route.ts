import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { transact } from "@/lib/store";
import { currentUser, execute, snapshot } from "@/lib/service";
import { z } from "zod";
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host"))
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("hobly_session")?.value;
    const body = z
      .object({ action: z.string().max(80), input: z.unknown() })
      .parse(await request.json());
    const result = await transact(async (db) => {
      let user = currentUser(db, token);
      const outcome = await execute(db, user, body.action, body.input || {});
      let newToken: string | undefined;
      if (outcome.login) {
        if (token) delete db.sessions[token];
        newToken = randomBytes(32).toString("hex");
        db.sessions[newToken] = {
          userId: outcome.login,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        };
        user = db.profiles.find((p) => p.id === outcome.login)!;
      }
      if (outcome.logout) {
        if (token) delete db.sessions[token];
        user = null;
      }
      return {
        state: snapshot(db, user),
        value: outcome.value,
        newToken,
        logout: outcome.logout,
      };
    });
    if (result.newToken)
      cookieStore.set("hobly_session", result.newToken, {
        httpOnly: true,
        sameSite: "lax",
        secure:
          process.env.NODE_ENV === "production" &&
          new URL(request.url).protocol === "https:",
        path: "/",
        maxAge: 7 * 86400,
      });
    if (result.logout) cookieStore.delete("hobly_session");
    return Response.json(
      { state: result.state, value: result.value },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    const error =
      e instanceof z.ZodError
        ? "Please check the form fields and try again."
        : (e as Error).message;
    return Response.json({ error }, { status: 400 });
  }
}
