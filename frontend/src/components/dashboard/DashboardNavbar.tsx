import * as React from "react";
import { Bell, ChevronDown, LogOut, Menu, X } from "lucide-react";
import { TransitionLink, useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const DASH_NAV_ITEMS = [
  { key: "home", label: "Home" },
  { key: "wardrobe", label: "Wardrobe" },
  { key: "looks", label: "Looks" },
  { key: "about", label: "About" },
] as const;

interface DashboardNavbarProps {
  username: string;
  activeTab: string;
  onTabChange: (tab: string, originEl?: HTMLElement | null) => void;
}

export function DashboardNavbar({
  username,
  activeTab,
  onTabChange,
}: DashboardNavbarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [notifNote, setNotifNote] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const { user, signOut } = useAuth();
  const { navigateImmediate } = useClipReveal();

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    setProfileOpen(false);
    setMobileOpen(false);
    const result = await signOut();
    if (result.error) {
      setSignOutError(result.error);
      setSigningOut(false);
      return;
    }
    navigateImmediate("/login", { replace: true });
    setSigningOut(false);
  };

  React.useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
        setNotifNote(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const initial = username.charAt(0).toUpperCase() || "I";

  return (
    <header className="relative z-40 w-full px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex h-14 max-w-[1420px] items-center justify-between gap-4 rounded-full border border-white/75 bg-[#FBF8F3]/68 px-5 shadow-[0_10px_32px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl sm:h-[58px] sm:px-7">
        {/* Left: Brand Wordmark */}
        <TransitionLink
          to="/"
          direction="collapse"
          className="shrink-0 font-editorial text-[21px] font-medium uppercase tracking-[0.28em] text-[#1E1A16] outline-none transition-opacity hover:opacity-75 focus-visible:ring-1 focus-visible:ring-ring"
        >
          Aureva
        </TransitionLink>

        {/* Centre: Dashboard Navigation */}
        <nav
          aria-label="Dashboard navigation"
          className="hidden items-center gap-8 md:flex lg:gap-10"
        >
          {DASH_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            if (item.key === "about") {
              return (
                <TransitionLink
                  key={item.key}
                  to="/#about"
                  direction="collapse"
                  className="group relative py-1 text-[13px] font-medium text-[#5A5147] outline-none transition-colors hover:text-[#1E1A16]"
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left scale-x-0 bg-[#1E1A16] transition-transform duration-300 group-hover:scale-x-100"
                  />
                </TransitionLink>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={(e) => onTabChange(item.key, e.currentTarget)}
                className={cn(
                  "group relative py-1 text-[13px] font-medium outline-none transition-colors",
                  isActive ? "text-[#1E1A16]" : "text-[#5A5147] hover:text-[#1E1A16]",
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left bg-[#1E1A16] transition-transform duration-300",
                    isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </button>
            );
          })}
        </nav>

        {/* Right: Notification Bell & Profile Pill */}
        <div ref={menuRef} className="relative flex items-center gap-2.5 sm:gap-3.5">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotifNote((prev) => !prev);
              setProfileOpen(false);
            }}
            className="inline-flex size-9 items-center justify-center rounded-full border border-[#1E1A16]/12 bg-white/55 text-[#1E1A16] outline-none transition-colors hover:bg-white/85 focus-visible:ring-1 focus-visible:ring-ring"
          >
            <Bell className="size-4 stroke-[1.6]" />
          </button>

          <button
            type="button"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifNote(false);
            }}
            className="hidden items-center gap-2 rounded-full border border-[#1E1A16]/10 bg-white/60 py-1 pl-1 pr-3 text-[13px] font-medium text-[#1E1A16] outline-none transition-colors hover:bg-white/85 focus-visible:ring-1 focus-visible:ring-ring sm:inline-flex"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-[#626B4F] to-[#414734] text-[11px] font-semibold text-[#F8F5EE]">
              {initial}
            </span>
            <span>Hi, {username}</span>
            <ChevronDown className="size-3.5 stroke-[1.7] text-[#5A5147]" />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex size-9 items-center justify-center rounded-full text-[#1E1A16] outline-none transition-opacity hover:opacity-70 md:hidden"
          >
            {mobileOpen ? (
              <X className="size-5 stroke-[1.6]" />
            ) : (
              <Menu className="size-5 stroke-[1.6]" />
            )}
          </button>

          {notifNote && (
            <div
              role="status"
              className="absolute right-0 top-12 w-60 rounded-2xl border border-white/80 bg-[#FBF8F3]/95 p-4 text-xs leading-relaxed text-[#5A5147] shadow-[0_14px_38px_rgba(32,26,20,0.12)] backdrop-blur-xl"
            >
              <p className="font-medium text-[#1E1A16]">No new notifications</p>
              <p className="mt-1">
                Styling alerts and weather suggestions appear here once live sync is
                enabled.
              </p>
            </div>
          )}

          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 overflow-hidden rounded-2xl border border-white/80 bg-[#FBF8F3]/95 p-1.5 text-xs shadow-[0_14px_38px_rgba(32,26,20,0.12)] backdrop-blur-xl">
              <div className="border-b border-[#1E1A16]/10 px-3 py-2">
                <p className="font-medium text-[#1E1A16]">{username}</p>
                <p className="truncate text-[11px] text-[#6B6156]">
                  {user?.email ?? "Signed in"}
                </p>
              </div>
              <TransitionLink
                to="/"
                direction="collapse"
                className="block rounded-xl px-3 py-2 text-[#1E1A16] transition-colors hover:bg-[#1E1A16]/6"
              >
                Back to Landing Page
              </TransitionLink>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[#7A2E2A] transition-colors hover:bg-[#7A2E2A]/8 disabled:opacity-50"
              >
                <LogOut className="size-3.5 stroke-[1.75]" />
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <nav
          aria-label="Mobile dashboard navigation"
          className="mx-auto mt-2.5 flex max-w-[1420px] flex-col divide-y divide-[#1E1A16]/10 rounded-2xl border border-white/75 bg-[#FBF8F3]/90 px-5 py-2 shadow-[0_16px_40px_rgba(36,28,22,0.12)] backdrop-blur-xl md:hidden"
        >
          {DASH_NAV_ITEMS.map((item) =>
            item.key === "about" ? (
              <TransitionLink
                key={item.key}
                to="/#about"
                direction="collapse"
                className="py-3 text-sm font-medium text-[#5A5147]"
              >
                {item.label}
              </TransitionLink>
            ) : (
              <button
                key={item.key}
                type="button"
                onClick={(e) => {
                  onTabChange(item.key, e.currentTarget);
                  setMobileOpen(false);
                }}
                className={cn(
                  "py-3 text-left text-sm font-medium",
                  activeTab === item.key ? "text-[#1E1A16]" : "text-[#5A5147]",
                )}
              >
                {item.label}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="flex items-center gap-2 py-3 text-left text-sm font-medium text-[#7A2E2A] disabled:opacity-50"
          >
            <LogOut className="size-4 stroke-[1.7]" />
            {signingOut ? "Signing out..." : "Sign Out"}
          </button>
        </nav>
      )}

      {signOutError && (
        <div
          role="alert"
          className="mx-auto mt-2 max-w-[1420px] rounded-2xl border border-destructive/30 bg-[#FAF1EE]/95 px-4 py-2 text-xs text-[#7A2E2A] shadow-sm backdrop-blur-md"
        >
          {signOutError}
        </div>
      )}
    </header>
  );
}
