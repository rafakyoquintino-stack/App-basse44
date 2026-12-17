import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { createCheckoutSession, grantPurchase, stripeGet } from "@/lib/stripe.server";

// The public origin of the app (published or builder preview). Never derived from
// the request URL or Host: preview requests arrive on an internal address.
function appOrigin() {
  const origin = getRequest().headers.get("base44-api-url");
  if (!origin) throw new Error("Não foi possível iniciar o pagamento agora.");
  return origin.replace(/\/+$/, "");
}

async function ownsEbook(base44, ebookId, userId) {
  const page = await base44.entities.Purchase.filter(
    { ebook_id: ebookId, buyer_user_id: userId, status: "paid" },
    { limit: 1 }
  );
  return Boolean(page.items?.length);
}

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ebookId: z.string().min(1).max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const ebook = await base44.entities.Ebook.get(data.ebookId);
    if (!ebook || ebook.status !== "published") throw new Error("Este e-book não está disponível.");

    const price = Math.round(Number(ebook.price_cents) || 0);
    if (price <= 0) throw new Error("Este e-book não está à venda.");

    if (await ownsEbook(base44, ebook.id, context.user.id)) {
      return { alreadyOwned: true, url: null, ebookId: ebook.id };
    }

    const origin = appOrigin();
    const purchase = await base44.entities.Purchase.create({
      ebook_id: ebook.id,
      ebook_title: ebook.title,
      buyer_user_id: context.user.id,
      buyer_email: context.user.email,
      amount_cents: price,
      currency: "brl",
      status: "pending",
      provider: "stripe",
    });

    const session = await createCheckoutSession({
      ebook,
      purchaseId: purchase.id,
      buyerId: context.user.id,
      successUrl: `${origin}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}/ebook/${ebook.id}`,
    });

    await base44.entities.Purchase.update(purchase.id, { session_id: session.id });
    return { alreadyOwned: false, url: session.url, ebookId: ebook.id };
  });

// Reconciliation for the page Stripe sends the buyer back to: the session is read
// from Stripe itself, so a hand-crafted success URL proves nothing.
export const syncPurchase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1).max(200) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const session = await stripeGet(`checkout/sessions/${encodeURIComponent(data.sessionId)}`);
    if (session.metadata?.buyer_user_id !== context.user.id) return { paid: false };
    const result = await grantPurchase(base44, session);
    return { paid: result.granted, ebookId: result.ebookId || session.metadata?.ebook_id || null };
  });

export const getBookFileUrl = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ebookId: z.string().min(1).max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    if (context.user.role !== "admin" && !(await ownsEbook(base44, data.ebookId, context.user.id))) {
      throw Object.assign(new Error("Você ainda não tem este e-book."), { status: 403 });
    }

    const files = await base44.entities.EbookFile.filter({ ebook_id: data.ebookId }, { limit: 1 });
    const file = files.items?.[0];
    if (!file?.file_uri) throw new Error("O arquivo deste e-book ainda não foi enviado.");

    if (/^https?:\/\//i.test(file.file_uri)) return { url: file.file_uri };

    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
      file_uri: file.file_uri,
      expires_in: 3600,
    });
    return { url: signed_url };
  });