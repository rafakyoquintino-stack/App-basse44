import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import PdfViewer from "@/components/reader/PdfViewer";
import { base44 } from "@/api/base44Client";
import { getBookFileUrl } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/read/$ebookId")({
  head: () => ({ meta: [{ title: "Lendo — Vellum" }] }),
  component: ReaderPage,
});

function ReaderPage() {
  const { ebookId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: "loading", url: null, title: "", startPage: 1, error: null });
  const saveTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [book, saved] = await Promise.all([
          base44.entities.Ebook.get(ebookId),
          base44.entities.ReadingProgress.filter(
            { ebook_id: ebookId, created_by_id: user?.id },
            { limit: 1 }
          ),
        ]);
        const { url } = await getBookFileUrl({ data: { ebookId } });
        if (!alive) return;
        setState({
          status: "ready",
          url,
          title: book.title,
          startPage: saved.items?.[0]?.page || 1,
          error: null,
        });
      } catch (error) {
        if (alive) {
          setState({
            status: "error",
            url: null,
            title: "",
            startPage: 1,
            error: error?.message || "Não foi possível abrir este e-book.",
          });
        }
      }
    })();
    return () => {
      alive = false;
      clearTimeout(saveTimer.current);
    };
  }, [ebookId, user?.id]);

  const handlePageChange = useCallback(
    (page, total) => {
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        const payload = {
          ebook_id: ebookId,
          page,
          total_pages: total,
          percent: total ? Math.round((page / total) * 100) : 0,
          last_read_at: new Date().toISOString(),
        };
        try {
          const existing = await base44.entities.ReadingProgress.filter(
            { ebook_id: ebookId, created_by_id: user?.id },
            { limit: 1 }
          );
          const current = existing.items?.[0];
          if (current) await base44.entities.ReadingProgress.update(current.id, payload);
          else await base44.entities.ReadingProgress.create(payload);
        } catch (error) {
          console.error("progress_save_failed", error);
        }
      }, 900);
    },
    [ebookId, user?.id]
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-[#0a0908]">
      <div className="flex items-center gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => navigate({ to: "/ebook/$ebookId", params: { ebookId } })}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
          aria-label="Fechar leitor"
        >
          <ArrowLeft className="h-4 w-4 text-foreground/80" strokeWidth={1.8} />
        </button>
        <p className="line-clamp-1 flex-1 font-display text-[15px] text-foreground/90">
          {state.title || "Leitura"}
        </p>
      </div>

      {state.status === "loading" && (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
        </div>
      )}

      {state.status === "error" && (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="font-display text-[19px] text-foreground">{state.error}</p>
          <button
            type="button"
            onClick={() => navigate({ to: "/ebook/$ebookId", params: { ebookId } })}
            className="mt-4 text-[12px] text-primary"
          >
            Voltar ao livro
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <PdfViewer url={state.url} initialPage={state.startPage} onPageChange={handlePageChange} />
      )}
    </div>
  );
}