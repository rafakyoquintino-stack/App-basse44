import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { syncPurchase } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/purchase/success")({
  head: () => ({ meta: [{ title: "Compra — Vellum" }] }),
  validateSearch: (search) => ({ session_id: search.session_id }),
  component: PurchaseSuccess,
});

function PurchaseSuccess() {
  const { session_id: sessionId } = Route.useSearch();
  const [state, setState] = useState({ status: "checking", ebookId: null, message: null });

  useEffect(() => {
    if (!sessionId) {
      setState({ status: "pending", ebookId: null, message: "Sessão de pagamento não informada." });
      return;
    }
    let alive = true;
    syncPurchase({ data: { sessionId } })
      .then((result) => {
        if (!alive) return;
        setState({
          status: result.paid ? "paid" : "pending",
          ebookId: result.ebookId,
          message: result.paid ? null : "O pagamento ainda está sendo confirmado.",
        });
      })
      .catch(() => {
        if (alive) {
          setState({
            status: "pending",
            ebookId: null,
            message: "Não conseguimos confirmar agora. O acesso aparece na sua biblioteca assim que o pagamento for aprovado.",
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [sessionId]);

  const Icon =
    state.status === "paid" ? CheckCircle2 : state.status === "checking" ? Loader2 : Clock;

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-8 text-center">
      <Icon
        className={`h-12 w-12 ${
          state.status === "paid" ? "text-primary" : "text-muted-foreground/70"
        } ${state.status === "checking" ? "animate-spin" : ""}`}
        strokeWidth={1.3}
      />
      <h1 className="mt-6 font-display text-[26px] leading-tight text-foreground">
        {state.status === "paid"
          ? "Pagamento confirmado"
          : state.status === "checking"
            ? "Confirmando pagamento"
            : "Pagamento em processamento"}
      </h1>
      <p className="mt-2 max-w-[280px] text-[12px] leading-relaxed text-muted-foreground">
        {state.status === "paid"
          ? "O e-book já está na sua biblioteca."
          : state.message || "Isso pode levar alguns instantes."}
      </p>

      <div className="mt-8 w-full max-w-[280px] space-y-2.5">
        {state.status === "paid" && state.ebookId && (
          <Link
            to="/read/$ebookId"
            params={{ ebookId: state.ebookId }}
            className="block rounded-xl bg-primary py-3.5 text-[12px] font-medium uppercase tracking-[0.16em] text-primary-foreground"
          >
            Começar a ler
          </Link>
        )}
        <Link
          to="/library"
          className="block rounded-xl border border-white/[0.08] bg-white/[0.02] py-3.5 text-[12px] uppercase tracking-[0.16em] text-foreground/80"
        >
          Ir para a biblioteca
        </Link>
      </div>
    </div>
  );
}