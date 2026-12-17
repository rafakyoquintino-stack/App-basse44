import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";

export default function PdfViewer({ url, initialPage = 1, onPageChange }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const docRef = useRef(null);
  const taskRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage || 1);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const response = await fetch(url);
        if (!response.ok) throw new Error("download failed");
        const bytes = new Uint8Array(await response.arrayBuffer());
        const doc = await pdfjs.getDocument({ data: bytes }).promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        docRef.current = doc;
        setTotal(doc.numPages);
        setPage((current) => Math.min(Math.max(1, current), doc.numPages));
        setStatus("ready");
      } catch (error) {
        console.error("pdf_load_failed", error);
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      taskRef.current?.cancel?.();
      docRef.current?.destroy?.();
      docRef.current = null;
    };
  }, [url]);

  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (status !== "ready" || !doc || !canvas || !width) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const scale = Math.max(0.4, Math.min(2.4, width / base.width));
        const viewport = pdfPage.getViewport({ scale });
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        taskRef.current?.cancel?.();
        const task = pdfPage.render({
          canvasContext: canvas.getContext("2d"),
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        taskRef.current = task;
        await task.promise;
      } catch (error) {
        if (error?.name !== "RenderingCancelledException") console.error("pdf_render_failed", error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, status, width]);

  useEffect(() => {
    if (status === "ready" && total) onPageChange?.(page, total);
  }, [page, total, status, onPageChange]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={wrapRef} className="flex flex-1 items-start justify-center overflow-y-auto px-3 py-4">
        {status === "loading" && (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
          </div>
        )}
        {status === "error" && (
          <div className="mt-20 px-6 text-center">
            <p className="font-display text-[18px] text-foreground">Não foi possível abrir o arquivo</p>
            <a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-[12px] text-primary">
              Abrir em outra aba
            </a>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={`rounded-sm bg-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] ${
            status === "ready" ? "" : "hidden"
          }`}
        />
      </div>

      {status === "ready" && (
        <div className="border-t border-white/[0.06] bg-[#0a0908]/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] disabled:opacity-30"
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4 text-foreground/80" strokeWidth={1.8} />
            </button>
            <div className="flex-1">
              <Slider
                value={[page]}
                min={1}
                max={total || 1}
                step={1}
                onValueChange={([value]) => setPage(value)}
              />
            </div>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(total, p + 1))}
              disabled={page >= total}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] disabled:opacity-30"
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4 text-foreground/80" strokeWidth={1.8} />
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">
            {page} / {total}
          </p>
        </div>
      )}
    </div>
  );
}