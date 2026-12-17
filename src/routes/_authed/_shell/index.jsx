import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import BookCover from "@/components/book/BookCover";
import BookCard from "@/components/book/BookCard";
import { base44 } from "@/api/base44Client";
import { formatPrice } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/_shell/")({
  head: () => ({ meta: [{ title: "Vellum — Loja" }] }),
  component: Storefront,
});

function Storefront() {
  const { user } = useAuth();
  const [books, setBooks] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    base44.entities.Ebook.filter({ status: "published" }, { sort: "-created_date", limit: 60 })
      .then((page) => {
        if (alive) setBooks(page.items ?? []);
      })
      .catch(() => {
        if (alive) {
          setBooks([]);
          setError("Não foi possível carregar o catálogo.");
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const firstName = (user?.full_name || "").split(" ")[0];
  const featured = books?.[0];
  const rest = books?.slice(1) ?? [];
  const categories = [...new Set((books ?? []).map((b) => b.category).filter(Boolean))];

  return (
    <div className="px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.42em] text-primary/80">Vellum</p>
          <h1 className="mt-2 font-display text-[30px] leading-[1.1] text-foreground">
            {firstName ? `Boa leitura, ${firstName}.` : "Boa leitura."}
          </h1>
        </div>
        <Link
          to="/account"
          className="mt-1 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
        >
          <span className="font-display text-[15px] text-primary">
            {(user?.full_name || "V").charAt(0).toUpperCase()}
          </span>
        </Link>
      </header>

      {books === null && (
        <div className="mt-8 space-y-4">
          <div className="h-[184px] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
          <div className="flex gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[200px] w-[132px] animate-pulse rounded-[4px] bg-white/[0.03]" />
            ))}
          </div>
        </div>
      )}

      {books?.length === 0 && (
        <div className="mt-20 text-center">
          <p className="font-display text-[19px] text-foreground">
            {error || "O catálogo está sendo montado"}
          </p>
          <p className="mx-auto mt-2 max-w-[250px] text-[12px] leading-relaxed text-muted-foreground">
            {error
              ? "Tente novamente em instantes."
              : "Assim que os primeiros títulos forem publicados, eles aparecem aqui."}
          </p>
        </div>
      )}

      {featured && (
        <section className="mt-7">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(150deg,rgba(201,169,106,0.10),rgba(255,255,255,0.02)_45%,transparent)] p-5">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.28em] text-primary">
              <Sparkles className="h-3 w-3" strokeWidth={1.8} />
              Destaque
            </div>
            <div className="mt-4 flex gap-4">
              <BookCover book={featured} className="aspect-[2/3] w-[104px] shrink-0" />
              <div className="flex min-w-0 flex-col justify-between">
                <div>
                  <h2 className="font-display text-[22px] leading-[1.15] text-foreground">{featured.title}</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">{featured.author}</p>
                  <p className="mt-2.5 line-clamp-3 text-[12px] leading-relaxed text-muted-foreground/80">
                    {featured.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-primary">{formatPrice(featured.price_cents)}</span>
                  <Link
                    to="/ebook/$ebookId"
                    params={{ ebookId: featured.id }}
                    className="flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-primary-foreground transition-opacity active:opacity-80"
                  >
                    Ver livro
                    <ChevronRight className="h-3 w-3" strokeWidth={2.4} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5">
          {categories.map((category, index) => (
            <span
              key={category}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] tracking-[0.06em] ${
                index === 0
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-white/10 bg-white/[0.02] text-muted-foreground"
              }`}
            >
              {category}
            </span>
          ))}
        </div>
      )}

      {rest.length > 0 && (
        <section className="mt-7">
          <div className="flex items-end justify-between">
            <h3 className="font-display text-[20px] text-foreground">Novidades</h3>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/60">
              {books.length} títulos
            </span>
          </div>
          <div className="no-scrollbar -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 pb-1">
            {rest.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {books && books.length > 0 && (
        <section className="mt-8">
          <h3 className="font-display text-[20px] text-foreground">Todo o catálogo</h3>
          <div className="mt-4 space-y-3">
            {books.map((book) => (
              <Link
                key={book.id}
                to="/ebook/$ebookId"
                params={{ ebookId: book.id }}
                className="flex items-center gap-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors active:bg-white/[0.04]"
              >
                <BookCover book={book} compact className="aspect-[2/3] w-[46px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-display text-[16px] text-foreground">{book.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {book.author}
                    {book.pages ? ` · ${book.pages} páginas` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-medium text-primary">
                  {formatPrice(book.price_cents)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}