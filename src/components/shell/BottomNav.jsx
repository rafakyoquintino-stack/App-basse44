import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, Library, UserRound } from "lucide-react";

const items = [
  { to: "/", label: "Loja", icon: BookOpen },
  { to: "/library", label: "Biblioteca", icon: Library },
  { to: "/account", label: "Conta", icon: UserRound },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.06] bg-[#0a0908]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[540px] items-stretch justify-around px-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {items.map(({ to, label, icon: Icon }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className="group flex min-w-[72px] flex-col items-center gap-1 rounded-xl py-1.5 transition-colors"
            >
              <Icon
                className={`h-[19px] w-[19px] transition-colors ${
                  active ? "text-primary" : "text-muted-foreground group-hover:text-foreground/80"
                }`}
                strokeWidth={active ? 2 : 1.6}
              />
              <span
                className={`text-[10px] tracking-[0.14em] uppercase transition-colors ${
                  active ? "text-primary" : "text-muted-foreground/70"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}