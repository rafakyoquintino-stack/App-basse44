import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import EbookFormDialog from "@/components/admin/EbookFormDialog";
import BookCover from "@/components/book/BookCover";
import { base44 } from "@/api/base44Client";
import { formatPrice } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/_shell/admin")({
  head: () => ({ meta: [{ title: "Catálogo — Vellum" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const [books, setBooks] = useState(null);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    base44.entities.Ebook.filter({}, { sort: "-created_date", limit: 100 })
      .then((page) => setBooks(page.items ?? []))
      .catch(() => setBooks([]));
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    load();
  }, [isAdmin, load]);

  async function handleDelete(book) {
    if (!window.confirm(`Excluir "${book.title}"?`)) return;
    setBusyId(book.id);
    try {
      const files = await base44.entities.EbookFile.filter({ ebook_id: book.id }, { limit: 5 });
      await Promise.all((files.items ?? []).map((file) => base44.entities.EbookFile.delete(file.id)));
      await base44.entities.Ebook.delete(book.id);
      load();
    } finally {
      setBusyId(null);
    }
  }

  if (!isAdmin) {
    return (
      <div className="px-5 pt-24 text-center">
        <p className="font-display text-[19px] text-foreground">Área do administrador</p>
        <p className="mt-2 text-[12px] text-muted-foreground">Sua conta não tem acesso a esta página.</p>
        <button type="button" onClick={() => navigate({ to: "/" })} className="mt-4 text-[12px] text-primary">
          Voltar à loja
        </button>
      </div>
    );
  }

  return (
    <div className="px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.42em] text-primary/80">Catálogo</p>
          <h1 className="mt-2 font-display text-[30px] leading-tight text-foreground">E-books</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-primary-foreground"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
          Novo
        </button>
      </div>

      {books === null && (
        <div className="mt-10 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
        </div>
      )}

      {books?.length === 0 && (
        <p className="mt-16 text-center text-[12px] text-muted-foreground">
          Nenhum e-book cadastrado ainda.
        </p>
      )}

      <div className="mt-6 space-y-3">
        {(books ?? []).map((book) => (
          <div
            key={book.id}
            className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
          >
            <BookCover book={book} compact className="aspect-[2/3] w-[42px] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 font-display text-[15px] text-foreground">{book.title}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {formatPrice(book.price_cents)} ·{" "}
                <span className={book.status === "published" ? "text-primary" : "text-muted-foreground/70"}>
                  {book.status === "published" ? "publicado" : "rascunho"}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(book);
                setOpen(true);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10"
              aria-label="Editar"
            >
              <Pencil className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => handleDelete(book)}
              disabled={busyId === book.id}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 disabled:opacity-40"
              aria-label="Excluir"
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive/80" strokeWidth={1.8} />
            </button>
          </div>
        ))}
      </div>

      <EbookFormDialog open={open} onOpenChange={setOpen} ebook={editing} onSaved={load} />
    </div>
  );
}