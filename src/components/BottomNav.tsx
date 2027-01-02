import React, { useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, ChartColumn, Sun, type LucideIcon } from "lucide-react";
import { useHideOnScroll } from "../hooks/useHideOnScroll";

interface NavTab {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Other addresses that belong to the same tab. */
  alsoAt?: string[];
}

const TABS: NavTab[] = [
  { path: "/dashboard", label: "Today", icon: Sun, alsoAt: ["/review"] },
  { path: "/surahs", label: "Quran", icon: BookOpen, alsoAt: ["/surah/", "/juz"] },
  { path: "/progress", label: "Progress", icon: ChartColumn, alsoAt: ["/words"] },
];

/** The app's tabs, within reach of the thumb. They leave while scrolling down and return on the way up. */
export const BottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement | null>(null);

  // The Mushaf uses the whole screen
  const isReader = pathname.startsWith("/page/");

  const isAway = useHideOnScroll({
    barRef: navRef,
    scroller: ".app-main",
    resetKey: pathname,
    isPaused: Boolean(searchParams.get("verse")),
    isDisabled: isReader,
  });

  if (isReader) return null;

  const renderTab = ({ path, label, icon: Icon, alsoAt = [] }: NavTab) => {
    const isActive = [path, ...alsoAt].some((start) => pathname.startsWith(start));
    return (
      <button
        key={path}
        type="button"
        className={`nav-tab ${isActive ? "is-active" : ""}`}
        aria-current={isActive ? "page" : undefined}
        onClick={() => {
          if (pathname !== path) navigate(path);
          else document.querySelector(".app-main")?.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <span className="nav-tab-icon">
          <Icon size={22} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
        </span>
        <span>{label}</span>
      </button>
    );
  };

  return (
    <nav
      ref={navRef}
      className={`bottom-nav ${isAway ? "is-away" : ""}`}
      aria-label="Primary navigation"
    >
      <div className="bottom-nav-inner">
        {TABS.map(renderTab)}
      </div>
    </nav>
  );
};
