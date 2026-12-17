import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import BookCover from "@/components/book/BookCover";

export default function LibraryCard({ book, progress }) {
  const percent = Math.round(Number(progress?.percent) || 0);

  return (
    <Link
      to="/ebook/$ebookId"
      params={{ ebookId: book.id }}
      className="flex gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors active:bg-white/[0.04]"
    >
      <BookCover book={book} compact className="aspect-[2/3] w-[62px] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <p className="line-clamp-2 font-display text-[17px] leading-tight text-foreground">{book.title}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{book.author}</p>
        </div>
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground/80">
            <span>{progress ? `Página ${progress.page}` : "Não iniciado"}</span>
            <span className="text-primary">{percent}%</span>
          </div>
          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
      <div className="flex items-center pr-1">
        <BookOpen className="h-4 w-4 text-primary/70" strokeWidth={1.6} />
      </div>
    </Link>
  );
}