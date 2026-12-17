import { Link } from "@tanstack/react-router";
import BookCover from "@/components/book/BookCover";
import { formatPrice } from "@/lib/format";

export default function BookCard({ book }) {
  return (
    <Link
      to="/ebook/$ebookId"
      params={{ ebookId: book.id }}
      className="group block w-[132px] shrink-0"
    >
      <div className="transition-transform duration-300 group-active:scale-[0.97]">
        <BookCover book={book} compact className="aspect-[2/3] w-full" />
      </div>
      <p className="mt-2.5 line-clamp-1 font-display text-[15px] leading-tight text-foreground">{book.title}</p>
      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{book.author}</p>
      <p className="mt-1 text-[11px] font-medium text-primary">{formatPrice(book.price_cents)}</p>
    </Link>
  );
}