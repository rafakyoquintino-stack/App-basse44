import { createFileRoute } from "@tanstack/react-router";

// Stripe calls this public endpoint directly. The signature is verified against
// the raw request body before any event data is trusted.
export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const { verifyStripeSignature, grantPurchase } = await import("@/lib/stripe.server");

        const event = await verifyStripeSignature({ request });
        if (!event) return Response.json({ error: "Unauthorized" }, { status: 401 });

        if (
          event.type === "checkout.session.completed" ||
          event.type === "checkout.session.async_payment_succeeded"
        ) {
          const session = event.data?.object;
          try {
            const result = await grantPurchase(context.getBase44().asServiceRole, session);
            if (!result.granted && session?.payment_status === "paid") {
              // Ask Stripe to retry if our local purchase record is not ready yet.
              return Response.json({ error: "Purchase could not be reconciled yet" }, { status: 500 });
            }
            console.log("stripe_webhook_processed", event.type, session?.id, result.granted);
          } catch (error) {
            // A non-2xx response lets Stripe retry transient persistence failures.
            console.error("stripe_webhook_processing_failed", event.id, error?.message);
            return Response.json({ error: "Webhook processing failed" }, { status: 500 });
          }
        }

        return Response.json({ received: true });
      },
    },
  },
});
