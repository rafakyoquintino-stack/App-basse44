import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookMarked, Loader2 } from "lucide-react";
import LibraryCard from "@/components/book/LibraryCard";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/_shell/library")({
  head: () => ({ meta: [{ title: "Biblioteca — Vellum" }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const purchases = await base44.entities.Purchase.filter(
        { status: "paid" },
        { sort: "-created_date", limit: 100 }
      );
      const ids = [...new Set((purchases.items ?? []).map((p) => p.ebook_id))];
      if (ids.length === 0) {
        if (alive) setBooks([]);
        return;
      }
      const [catalog, saved] = await Promise.all([
        base44.entities.Ebook.filter({ id: { $in: ids } }, { limit: 100 }),
        base44.entities.ReadingProgress.filter({ created_by_id: user?.id }, { limit: 100 }),
      ]);
      if (!alive) return;
      const byEbook = new Map((saved.items ?? []).map((p) => [p.ebook_id, p]));
      const owned = (catalog.items ?? []).map((book) => ({ book, progress: byEbook.get(book.id) }));
      setBooks(owned);
    })().catch(() => {
      if (alive) setBooks([]);
    });
    return () => {
      alive = false;
    };
  }, [user?.id]);

  return (
    <div className="px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
      <p className="text-[10px] uppercase tracking-[0.42em] text-primary/80">Sua estante</p>
      <h1 className="mt-2 font-display text-[30px] leading-tight text-foreground">Biblioteca</h1>

      {books === null && (
        <div className="mt-10 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
        </div>
      )}

      {books?.length === 0 && (
        <div className="mt-16 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
            <BookMarked className="h-6 w-6 text-primary/70" strokeWidth={1.4} />
          </div>
          <p className="mt-5 font-display text-[19px] text-foreground">Sua estante está vazia</p>
          <p className="mt-1.5 max-w-[240px] text-[12px] leading-relaxed text-muted-foreground">
            Os e-books que você comprar aparecem aqui, com o progresso de leitura salvo.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-primary"
          >
            Explorar a loja
          </Link>
        </div>
      )}

      {books?.length > 0 && (
        <div className="mt-6 space-y-3">
          {books.map(({ book, progress }) => (
            <LibraryCard key={book.id} book={book} progress={progress} />
          ))}
        </div>
      )}
    </div>
  );
}