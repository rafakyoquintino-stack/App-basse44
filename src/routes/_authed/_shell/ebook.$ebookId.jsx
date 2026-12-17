import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Loader2 } from "lucide-react";
import BookCover from "@/components/book/BookCover";
import { base44 } from "@/api/base44Client";
import { createCheckout } from "@/lib/server-fns";
import { formatPrice } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/_shell/ebook/$ebookId")({
  head: () => ({ meta: [{ title: "E-book — Vellum" }] }),
  component: EbookDetail,
});

function EbookDetail() {
  const { ebookId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ebook, setEbook] = useState(null);
  const [progress, setProgress] = useState(null);
  const [status, setStatus] = useState("loading");
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const book = await base44.entities.Ebook.get(ebookId);
        if (!alive) return;
        setEbook(book);
        const purchases = await base44.entities.Purchase.filter(
          { ebook_id: ebookId, status: "paid" },
          { limit: 1 }
        );
        if (!alive) return;
        if (purchases.items?.length) {
          setStatus("owned");
          const saved = await base44.entities.ReadingProgress.filter(
            { ebook_id: ebookId, created_by_id: user?.id },
            { limit: 1 }
          );
          if (alive) setProgress(saved.items?.[0] ?? null);
        } else {
          setStatus("for-sale");
        }
      } catch {
        if (alive) {
          setStatus("missing");
          setError("Este e-book não está disponível.");
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [ebookId, user?.id]);

  async function handleBuy() {
    setError(null);
    setBuying(true);
    // Open the tab inside the click, before awaiting: popup blockers only honour it there.
    const isFramed = window.self !== window.top;
    const checkoutTab = isFramed ? window.open("", "_blank") : null;
    if (isFramed && !checkoutTab) {
      setBuying(false);
      setError("Permita pop-ups para continuar para o pagamento.");
      return;
    }
    if (checkoutTab) checkoutTab.opener = null;

    try {
      const result = await createCheckout({ data: { ebookId } });
      if (result.alreadyOwned) {
        checkoutTab?.close();
        setStatus("owned");
        return;
      }
      if (checkoutTab) checkoutTab.location.replace(result.url);
      else window.location.assign(result.url);
    } catch (e) {
      checkoutTab?.close();
      setError(e?.message || "Não foi possível iniciar o pagamento.");
    } finally {
      setBuying(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (status === "missing") {
    return (
      <div className="px-5 pt-16 text-center">
        <p className="font-display text-[19px] text-foreground">{error}</p>
        <Link to="/" className="mt-4 inline-block text-[12px] text-primary">
          Voltar à loja
        </Link>
      </div>
    );
  }

  const percent = Math.round(Number(progress?.percent) || 0);

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-4 w-4 text-foreground/80" strokeWidth={1.8} />
        </button>
        <span className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground/70">
          {ebook.category || "E-book"}
        </span>
        <div className="h-9 w-9" />
      </div>

      <div className="mt-6 flex justify-center">
        <BookCover book={ebook} className="aspect-[2/3] w-[168px]" />
      </div>

      <div className="mt-7 px-5 text-center">
        <h1 className="font-display text-[27px] leading-[1.15] text-foreground">{ebook.title}</h1>
        <p className="mt-1.5 text-[12px] uppercase tracking-[0.16em] text-primary/80">{ebook.author}</p>
      </div>

      <div className="mt-5 flex justify-center gap-2">
        {[
          ebook.pages ? `${ebook.pages} páginas` : null,
          ebook.language || "Português",
          formatPrice(ebook.price_cents),
        ]
          .filter(Boolean)
          .map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground"
            >
              {chip}
            </span>
          ))}
      </div>

      {status === "owned" && progress && (
        <div className="mx-5 mt-6 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Você parou na página {progress.page}</span>
            <span className="text-primary">{percent}%</span>
          </div>
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}

      <div className="mt-6 px-5">
        <h2 className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground/70">Sobre o livro</h2>
        <p className="mt-2.5 whitespace-pre-line text-[13px] leading-relaxed text-foreground/80">
          {ebook.description || "Sem sinopse cadastrada."}
        </p>
      </div>

      {error && <p className="mt-5 px-5 text-center text-[12px] text-destructive">{error}</p>}

      <div className="mt-8 px-5">
        {status === "owned" ? (
          <Link
            to="/read/$ebookId"
            params={{ ebookId }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[12px] font-medium uppercase tracking-[0.16em] text-primary-foreground"
          >
            <BookOpen className="h-4 w-4" strokeWidth={2} />
            {progress ? "Continuar lendo" : "Começar a ler"}
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleBuy}
            disabled={buying}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[12px] font-medium uppercase tracking-[0.16em] text-primary-foreground disabled:opacity-60"
          >
            {buying && <Loader2 className="h-4 w-4 animate-spin" />}
            {buying ? "Abrindo pagamento" : `Comprar · ${formatPrice(ebook.price_cents)}`}
          </button>
        )}
        <p className="mt-3 text-center text-[10px] text-muted-foreground/60">
          Pagamento seguro via Stripe. O livro fica na sua biblioteca para sempre.
        </p>
      </div>
    </div>
  );
}