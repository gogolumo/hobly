import { verifyStripeEvent, processStripeEvent } from "@/lib/connected";
export async function POST(request: Request) {
  if (!process.env.STRIPE_WEBHOOK_SECRET || !process.env.STRIPE_SECRET_KEY)
    return Response.json(
      { error: "Stripe test integration is not configured." },
      { status: 503 },
    );
  const signature = request.headers.get("stripe-signature");
  if (!signature)
    return Response.json(
      { error: "A signed event is required." },
      { status: 400 },
    );
  let event;
  try {
    event = verifyStripeEvent(await request.text(), signature);
  } catch {
    return Response.json(
      { error: "Invalid event signature." },
      { status: 400 },
    );
  }
  try {
    await processStripeEvent(event);
    return Response.json({ received: true });
  } catch {
    return Response.json(
      { error: "Event processing failed; retry is safe." },
      { status: 500 },
    );
  }
}
