const STRIPE_API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-10-29.clover";

function secretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Pagamentos não configurados.");
  return key;
}

async function stripeFetch(path, init) {
  const res = await fetch(`${STRIPE_API}/${path}`, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    console.error("stripe_error", path, res.status, data?.error?.message);
    throw new Error(data?.error?.message || "Falha ao falar com o Stripe.");
  }
  return data;
}

export function stripePost(path, params, idempotencyKey) {
  return stripeFetch(path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": STRIPE_VERSION,
      "Idempotency-Key": idempotencyKey || crypto.randomUUID(),
    },
    body: params.toString(),
  });
}

export function stripeGet(path) {
  return stripeFetch(path, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Stripe-Version": STRIPE_VERSION,
    },
  });
}

// Stripe substitutes {CHECKOUT_SESSION_ID} only when the braces reach it literally,
// and URLSearchParams percent-encodes them.
export function createCheckoutSession({ ebook, purchaseId, buyerId, successUrl, cancelUrl }) {
  const params = new URLSearchParams({
    mode: "payment",
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: purchaseId,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "brl",
    "line_items[0][price_data][unit_amount]": String(Math.round(Number(ebook.price_cents))),
    "line_items[0][price_data][product_data][name]": ebook.title,
    "metadata[ebook_id]": ebook.id,
    "metadata[purchase_id]": purchaseId,
    "metadata[buyer_user_id]": buyerId,
  });
  if (ebook.description) {
    params.set("line_items[0][price_data][product_data][description]", ebook.description.slice(0, 300));
  }
  const appId = typeof process !== "undefined" ? process.env?.BASE44_APP_ID : undefined;
  if (appId) params.set("metadata[base44_app_id]", appId);

  const body = params.toString().replace("%7BCHECKOUT_SESSION_ID%7D", "{CHECKOUT_SESSION_ID}");
  return stripePost(
    "checkout/sessions",
    { toString: () => body },
    `checkout-${purchaseId}`
  );
}

// Verifies Stripe's `t=…,v1=…` signature over the raw body. Returns the parsed
// event (the verified caller), or null for 401.
export async function verifyStripeSignature({ request }) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const header = request.headers.get("stripe-signature");
  if (!secret) {
    console.error("stripe_webhook_no_secret");
    return null;
  }
  if (!header) {
    console.error("stripe_webhook_no_signature_header");
    return null;
  }

  const parts = header.split(",").reduce((acc, piece) => {
    const [key, value] = piece.split("=");
    if (key && value) acc[key.trim()] = value.trim();
    return acc;
  }, {});
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!timestamp || !signature) {
    console.error("stripe_webhook_bad_header", header);
    return null;
  }
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) {
    console.error("stripe_webhook_stale", timestamp);
    return null;
  }

  const body = await request.text();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`));
  const expected = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  let diff = expected.length === signature.length ? 0 : 1;
  for (let i = 0; i < Math.min(expected.length, signature.length); i += 1) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  if (diff !== 0) {
    console.error("stripe_webhook_signature_mismatch", expected.slice(0, 12));
    return null;
  }

  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

// A session only grants access when Stripe confirms the money moved and the
// amount/currency match what we recorded before redirecting.
export async function grantPurchase(base44, session) {
  if (session.metadata?.base44_test_checkout === "true") return { granted: false };
  if (session.payment_status !== "paid") return { granted: false };

  const purchaseId = session.metadata?.purchase_id || session.client_reference_id;
  let purchase = null;
  if (purchaseId) {
    purchase = await base44.entities.Purchase.get(purchaseId).catch(() => null);
  }
  if (!purchase) {
    const found = await base44.entities.Purchase.filter({ session_id: session.id }, { limit: 1 });
    purchase = found.items?.[0] || null;
  }
  if (!purchase) return { granted: false };
  if (purchase.status === "paid") return { granted: true, ebookId: purchase.ebook_id };

  const amount = Math.round(Number(session.amount_total));
  const currency = String(session.currency || "").toLowerCase();
  if (amount !== Math.round(Number(purchase.amount_cents)) || currency !== String(purchase.currency).toLowerCase()) {
    console.error("stripe_amount_mismatch", session.id, amount, purchase.amount_cents);
    return { granted: false };
  }

  await base44.entities.Purchase.update(purchase.id, {
    status: "paid",
    paid_at: new Date().toISOString(),
    session_id: session.id,
    provider: "stripe",
  });
  return { granted: true, ebookId: purchase.ebook_id };
}