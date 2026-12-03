import { z } from "zod";
import { demoEnabled } from "@/lib/store";
import { authenticatedSupabaseUser, createTestPayment } from "@/lib/connected";
export async function POST(request: Request) {
  if (demoEnabled())
    return Response.json(
      {
        error:
          "Test payments are disabled in the local demo. No payment is needed.",
      },
      { status: 503 },
    );
  try {
    const user = await authenticatedSupabaseUser(request);
    const { bookingId } = z
      .object({ bookingId: z.uuid() })
      .parse(await request.json());
    return Response.json(await createTestPayment(user.id, bookingId), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      {
        error:
          "Test payment is unavailable. Check connected-mode setup and the authenticated order.",
      },
      { status: 400 },
    );
  }
}
