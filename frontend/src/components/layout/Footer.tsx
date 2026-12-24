import { Link, useLocation, useNavigate } from "react-router-dom";
import { TransitionLink } from "@/components/transition/ClipRevealRouter";

export function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const jump = (id: string) => {
    if (location.pathname === "/") {
      if (id === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }
    navigate(id === "home" ? "/" : `/#${id}`);
  };

  return (
    <footer className="relative z-10 px-4 pb-8 pt-2 sm:px-6 lg:px-10">
      <div className="glass-nav mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 rounded-3xl px-7 py-6 sm:flex-row">
        <Link
          to="/"
          onClick={(e) => {
            if (location.pathname === "/") {
              e.preventDefault();
              jump("home");
            }
          }}
          className="font-editorial text-xl font-medium uppercase tracking-[0.26em] text-foreground transition-opacity hover:opacity-70"
        >
          Aureva
        </Link>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-7">
          <button
            type="button"
            onClick={() => jump("home")}
            className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => jump("about")}
            className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            About
          </button>
          <TransitionLink
            to="/login"
            direction="expand"
            className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Log In
          </TransitionLink>
          <TransitionLink
            to="/signup"
            direction="expand"
            className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign Up
          </TransitionLink>
        </nav>

        <p className="text-[11px] text-muted-foreground">
          &copy; {new Date().getFullYear()} Aureva
        </p>
      </div>
    </footer>
  );
}
