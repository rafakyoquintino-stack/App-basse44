import { createFileRoute, Outlet } from "@tanstack/react-router";
import BottomNav from "@/components/shell/BottomNav";

export const Route = createFileRoute("/_authed/_shell")({
  component: ShellLayout,
});

function ShellLayout() {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[380px] bg-[radial-gradient(120%_70%_at_50%_-20%,hsl(38_42%_62%_/_0.13),transparent_70%)]" />
      <div className="relative z-10 mx-auto w-full max-w-[540px] pb-28">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}