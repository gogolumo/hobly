// Server integration boundary. The local demo never calls these network operations.
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
export function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export function stripeTest() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_"))
    throw new Error(
      "A Stripe test-mode secret is required. Live mode is disabled.",
    );
  return new Stripe(key);
}
export function verifyStripeEvent(
  rawBody: string,
  signature: string,
  secret = process.env.STRIPE_WEBHOOK_SECRET,
) {
  if (!secret) throw new Error("Webhook secret is not configured.");
  return stripeTest().webhooks.constructEvent(rawBody, signature, secret);
}
export async function authenticatedSupabaseUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new Error("Supabase authentication is required.");
  const { data, error } = await supabaseServer().auth.getUser(token);
  if (error || !data.user) throw new Error("Invalid Supabase session.");
  return data.user;
}
export async function createTestPayment(userId: string, bookingId: string) {
  const db = supabaseServer();
  const { data: booking, error } = await db
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .eq("user_id", userId)
    .single();
  if (error || !booking || booking.status !== "confirmed")
    throw new Error("Eligible booking not found.");
  const { data: items, error: itemsError } = await db
    .from("booking_items")
    .select("price_cents, provider_id, providers(stripe_account_id)")
    .eq("booking_id", bookingId);
  if (
    itemsError ||
    !items?.length ||
    items.reduce((sum, i) => sum + i.price_cents, 0) !== booking.total_cents
  )
    throw new Error("Booking price snapshot is inconsistent.");
  const accounts = items.map((i) => {
    const p = i.providers as unknown as { stripe_account_id: string | null };
    if (!p?.stripe_account_id)
      throw new Error("Provider test onboarding is incomplete.");
    return p.stripe_account_id;
  });
  const stripe = stripeTest();
  const unique = [...new Set(accounts)];
  const { error: paymentError } = await db.from("payments").upsert(
    {
      booking_id: bookingId,
      amount_cents: booking.total_cents,
      currency: "eur",
    },
    { onConflict: "booking_id", ignoreDuplicates: true },
  );
  if (paymentError) throw paymentError;
  const intent = await stripe.paymentIntents.create(
    {
      amount: booking.total_cents,
      currency: "eur",
      automatic_payment_methods: { enabled: true },
      metadata: { booking_id: bookingId },
      transfer_group: "hobly_" + bookingId,
      ...(unique.length === 1
        ? {
            application_fee_amount: Math.round(booking.total_cents * 0.15),
            transfer_data: { destination: unique[0] },
          }
        : {}),
    },
    { idempotencyKey: "hobly-payment-" + bookingId },
  );
  const { error: bindError } = await db
    .from("payments")
    .update({ stripe_intent_id: intent.id })
    .eq("booking_id", bookingId);
  if (bindError) throw bindError;
  return {
    clientSecret: intent.client_secret,
    mode: "test",
    multiProviderTransfersPending: unique.length > 1,
  };
}
export async function processStripeEvent(event: Stripe.Event) {
  if (event.livemode) throw new Error("Live Stripe events are disabled.");
  if (
    ![
      "payment_intent.succeeded",
      "payment_intent.payment_failed",
      "charge.refunded",
    ].includes(event.type)
  )
    return;
  const obj = event.data.object as Stripe.PaymentIntent & {
    payment_intent?: string;
    refunded?: boolean;
  };
  const bookingId = obj.metadata?.booking_id;
  if (!bookingId) return;
  if (event.type === "charge.refunded" && !obj.refunded) return; // A partial refund must not mark the entire payment refunded.
  const { error } = await supabaseServer().rpc("apply_stripe_event", {
    p_id: event.id,
    p_type: event.type,
    p_intent: obj.payment_intent || obj.id,
    p_booking: bookingId,
    p_payload: event,
  });
  if (error) throw error;
}
