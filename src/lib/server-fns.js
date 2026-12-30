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

    // Reuse a pending purchase after a repeated click or a retried request.
    // The Stripe idempotency key below also makes retries for this purchase stable.
    const pending = await base44.entities.Purchase.filter(
      { ebook_id: ebook.id, buyer_user_id: context.user.id, status: "pending" },
      { limit: 1 }
    );
    let purchase = pending.items?.[0] || null;

    if (purchase?.session_id) {
      const previousSession = await stripeGet(
        `checkout/sessions/${encodeURIComponent(purchase.session_id)}`
      );

      if (previousSession.status === "open" && previousSession.url) {
        if (
          Math.round(Number(previousSession.amount_total)) !== price ||
          String(previousSession.currency || "").toLowerCase() !== "brl"
        ) {
          throw new Error(
            "Existe um checkout aberto com o preço anterior. Conclua ou aguarde essa sessão expirar antes de iniciar outro pagamento."
          );
        }
        return {
          alreadyOwned: false,
          url: previousSession.url,
          ebookId: ebook.id,
          checkoutReused: true,
        };
      }

      if (previousSession.payment_status === "paid") {
        const result = await grantPurchase(base44, previousSession);
        if (result.granted) return { alreadyOwned: true, url: null, ebookId: ebook.id };
        throw new Error(
          "O Stripe confirmou o pagamento, mas não foi possível validar a compra. Entre em contato com o suporte antes de tentar pagar novamente."
        );
      }

      if (previousSession.status === "expired" || previousSession.status === "complete") {
        await base44.entities.Purchase.update(purchase.id, { status: "failed" });
        purchase = null;
      } else {
        throw new Error("Já existe um pagamento em andamento. Tente novamente em instantes.");
      }
    }

    const origin = appOrigin();
    if (!purchase) {
      purchase = await base44.entities.Purchase.create({
        ebook_id: ebook.id,
        ebook_title: ebook.title,
        buyer_user_id: context.user.id,
        buyer_email: context.user.email,
        amount_cents: price,
        currency: "brl",
        status: "pending",
        provider: "stripe",
      });
    } else if (
      Math.round(Number(purchase.amount_cents)) !== price ||
      String(purchase.currency || "").toLowerCase() !== "brl"
    ) {
      await base44.entities.Purchase.update(purchase.id, {
        amount_cents: price,
        currency: "brl",
        ebook_title: ebook.title,
        buyer_email: context.user.email,
      });
    }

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

    // Never return a permanent external URL for a paid file: it can be copied
    // and shared outside the authenticated library. Store the PDF privately in
    // Base44 and keep its private file URI in EbookFile.file_uri.
    if (/^https?:\/\//i.test(file.file_uri)) {
      throw new Error(
        "Este e-book usa um link externo. Para proteger a compra, envie o PDF ao armazenamento privado e atualize o arquivo no painel."
      );
    }

    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
      file_uri: file.file_uri,
      expires_in: 300,
    });
    if (!signed_url) throw new Error("Não foi possível gerar o link seguro do e-book.");
    return { url: signed_url };
  });
