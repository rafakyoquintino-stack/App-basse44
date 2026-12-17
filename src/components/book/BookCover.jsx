import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const TONES = {
  ink: "linear-gradient(158deg,#232733 0%,#0b0c10 78%)",
  wine: "linear-gradient(158deg,#3a1d24 0%,#0d0709 78%)",
  forest: "linear-gradient(158deg,#1d2e28 0%,#080c0b 78%)",
  sand: "linear-gradient(158deg,#3b3324 0%,#0d0b08 78%)",
  indigo: "linear-gradient(158deg,#22203a 0%,#090910 78%)",
  ember: "linear-gradient(158deg,#3d2a1d 0%,#0d0906 78%)",
};

export default function BookCover({ book, className, compact = false }) {
  const tone = TONES[book?.cover_tone] || TONES.ink;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-[4px] bg-[#0b0c10] shadow-[0_22px_45px_-20px_rgba(0,0,0,0.95)]",
        className
      )}
    >
      {book?.cover_url ? (
        <Image
          src={book.cover_url}
          alt={book.title}
          fittingType="fill"
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-3" style={{ backgroundImage: tone }}>
          <span className="font-display text-[8px] uppercase tracking-[0.3em] text-white/35">Vellum</span>
          <div>
            <p
              className={cn(
                "font-display leading-[1.15] text-[#f0e7d6]",
                compact ? "text-[13px]" : "text-[17px]"
              )}
            >
              {book?.title}
            </p>
            <p className="mt-1 text-[8px] uppercase tracking-[0.2em] text-primary/75">{book?.author}</p>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[7px] bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
      <div className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}