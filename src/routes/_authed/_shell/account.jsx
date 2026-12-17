import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Library, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/_shell/account")({
  head: () => ({ meta: [{ title: "Conta — Vellum" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  const links = [
    { to: "/library", label: "Minha biblioteca", icon: Library },
    ...(isAdmin ? [{ to: "/admin", label: "Gerenciar catálogo", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
      <p className="text-[10px] uppercase tracking-[0.42em] text-primary/80">Conta</p>
      <h1 className="mt-2 font-display text-[30px] leading-tight text-foreground">
        {user?.full_name || "Leitor"}
      </h1>
      <p className="mt-1 text-[12px] text-muted-foreground">{user?.email}</p>

      <div className="mt-8 space-y-2">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3.5 transition-colors active:bg-white/[0.05]"
          >
            <span className="flex items-center gap-3 text-[13px] text-foreground">
              <Icon className="h-4 w-4 text-primary/70" strokeWidth={1.6} />
              {label}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground/60" strokeWidth={1.6} />
          </Link>
        ))}
      </div>

      <button
        type="button"
        onClick={() => logout()}
        className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3.5 text-left transition-colors active:bg-white/[0.05]"
      >
        <span className="text-[13px] text-foreground">Sair da conta</span>
        <LogOut className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
      </button>
    </div>
  );
}