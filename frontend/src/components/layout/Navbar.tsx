import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, User, X } from "lucide-react";
import { ScrollProgressHairline } from "@/components/motion/ScrollEffects";
import { TransitionLink, useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string>("home");
  const { user, signOut } = useAuth();
  const { navigateWithReveal, navigateImmediate } = useClipReveal();
  const location = useLocation();

  const handleSignOut = async () => {
    const result = await signOut();
    if (!result.error) {
      navigateImmediate("/login", { replace: true });
    }
  };

  React.useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  React.useEffect(() => {
    if (location.pathname !== "/") {
      setActiveId("");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] },
    );

    NAV_ITEMS.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  const handleNavigate = (id: string) => {
    setMobileOpen(false);
    if (location.pathname === "/") {
      if (id === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setActiveId("home");
        return;
      }
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
      return;
    }
    navigateWithReveal(id === "home" ? "/" : `/#${id}`, null, {
      direction: "collapse",
    });
  };

  const userName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0];

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 sm:px-6 lg:px-10">
      <div className="glass-nav relative mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 overflow-hidden rounded-full px-5 sm:h-[60px] sm:px-8">
        {/* Left: Brand Wordmark */}
        <Link
          to="/"
          onClick={(e) => {
            if (location.pathname === "/") {
              e.preventDefault();
              handleNavigate("home");
            }
          }}
          className="shrink-0 font-editorial text-[21px] font-medium uppercase tracking-[0.26em] text-foreground outline-none transition-opacity hover:opacity-70 focus-visible:ring-1 focus-visible:ring-ring"
        >
          Aureva
        </Link>

        {/* Centre: Home & About */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 sm:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={cn(
                  "group relative py-1 text-[11px] font-medium uppercase tracking-[0.22em] outline-none transition-colors focus-visible:ring-1 focus-visible:ring-ring",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 bottom-0 h-px origin-left bg-foreground transition-transform duration-300",
                    isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </button>
            );
          })}
        </nav>

        {/* Right: Log In / Sign Up */}
        <div className="hidden items-center gap-4 sm:flex">
          {user ? (
            <>
              <TransitionLink
                to="/dashboard"
                direction="expand"
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-foreground transition-opacity hover:opacity-75"
              >
                <User className="size-3.5 stroke-[1.5]" />
                {userName}
              </TransitionLink>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <TransitionLink
                to="/login"
                direction="expand"
                className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
              >
                Log In
              </TransitionLink>
              <TransitionLink
                to="/signup"
                direction="expand"
                className="whitespace-nowrap rounded-full bg-foreground px-4 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-primary-foreground outline-none transition-opacity hover:opacity-88 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Sign Up
              </TransitionLink>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex size-8 items-center justify-center text-foreground outline-none transition-opacity hover:opacity-70 focus-visible:ring-1 focus-visible:ring-ring sm:hidden"
        >
          {mobileOpen ? (
            <X className="size-5 stroke-[1.5]" />
          ) : (
            <Menu className="size-5 stroke-[1.5]" />
          )}
        </button>

        <ScrollProgressHairline />
      </div>

      {/* Mobile Glass Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="glass-panel mx-auto mt-2.5 flex max-w-6xl flex-col rounded-2xl px-6 py-4 sm:hidden"
        >
          <div className="flex flex-col divide-y divide-border/70">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={cn(
                  "py-3 text-left text-xs font-medium uppercase tracking-[0.22em] transition-colors",
                  activeId === item.id ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-border/70 pt-4">
            {user ? (
              <div className="flex w-full items-center justify-between">
                <TransitionLink
                  to="/dashboard"
                  direction="expand"
                  className="text-xs uppercase tracking-[0.16em] text-foreground underline underline-offset-4"
                >
                  Studio ({userName})
                </TransitionLink>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="text-xs uppercase tracking-[0.16em] text-muted-foreground underline underline-offset-4"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <TransitionLink
                  to="/login"
                  direction="expand"
                  className="flex-1 rounded-full border border-foreground/25 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-foreground transition-colors hover:border-foreground"
                >
                  Log In
                </TransitionLink>
                <TransitionLink
                  to="/signup"
                  direction="expand"
                  className="flex-1 rounded-full bg-foreground py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Sign Up
                </TransitionLink>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
