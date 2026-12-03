import { test } from "node:test";
import assert from "node:assert/strict";
import { stripeTest, verifyStripeEvent } from "../src/lib/connected";
test("Stripe signatures are verified against the unmodified raw body", () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_local_signature_only";
  const payload = JSON.stringify({
    id: "evt_fixture",
    object: "event",
    livemode: false,
    type: "payment_intent.succeeded",
    data: { object: { id: "pi_fixture" } },
  });
  const secret = "whsec_local_fixture";
  const signature = stripeTest().webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  assert.equal(verifyStripeEvent(payload, signature, secret).id, "evt_fixture");
  assert.throws(() => verifyStripeEvent(payload + " ", signature, secret));
  delete process.env.STRIPE_SECRET_KEY;
});
test("live payment credentials are rejected", () => {
  process.env.STRIPE_SECRET_KEY = "sk_live_deliberately_invalid";
  assert.throws(() => stripeTest(), /Live mode is disabled/);
  delete process.env.STRIPE_SECRET_KEY;
});
