"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import Menu from "./shared/layout/Menu/Menu";
import Footer from "./shared/layout/Footer/Footer";
import TransitionProvider from "./providers/TransitionProvider";

gsap.registerPlugin(ScrollTrigger);

const MOBILE_BREAKPOINT = 1000;
// Full-screen decks and the 3D wall own the whole viewport; skip footer there.
// Litter detail pages are normal scroll pages and keep the footer.
const FOOTER_EXCLUDED_EXACT = ["/mioty"];
const FOOTER_EXCLUDED_PREFIXES = ["/galeria"];

const LENIS_EASING = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

const LENIS_SHARED = {
  easing: LENIS_EASING,
  direction: "vertical",
  gestureOrientation: "vertical",
  infinite: false,
  wheelMultiplier: 1,
  orientation: "vertical",
  smoothWheel: true,
};

const LENIS_DESKTOP = {
  ...LENIS_SHARED,
  duration: 1.2,
  // Touch input stays native even before the viewport breakpoint is read.
  syncTouch: false,
  touchMultiplier: 2,
  lerp: 0.1,
};

/** Keep GSAP ScrollTrigger in sync with Lenis and refresh after route changes. */
function LenisScrollSync() {
  const pathname = usePathname();
  const lenis = useLenis();
  const skipFirstRefresh = useRef(true);

  useEffect(() => {
    if (!lenis) return;
    const onScroll = () => {
      // ScrollTrigger already listens to native scroll events. Lenis should
      // only drive it while Lenis is animating a non-native scroll.
      if (lenis.isScrolling !== "native") ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);
    return () => lenis.off("scroll", onScroll);
  }, [lenis]);

  useEffect(() => {
    // The first load is refreshed by ScrollTrigger itself, and the homepage
    // pins refresh again once they exist. Another pass here only repeats
    // those geometry reads. Later navigations still need one refresh.
    if (skipFirstRefresh.current) {
      skipFirstRefresh.current = false;
      return;
    }
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}

export default function ClientLayout({ children }) {
  const pathname = usePathname();

  // Start native so touch devices never mount Lenis's non-passive touchmove
  // listener before the viewport breakpoint is available.
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const updateScrollMode = () => setIsMobile(mediaQuery.matches);
    updateScrollMode();
    mediaQuery.addEventListener("change", updateScrollMode);
    return () => mediaQuery.removeEventListener("change", updateScrollMode);
  }, []);

  const showFooter =
    !FOOTER_EXCLUDED_EXACT.includes(pathname) &&
    !FOOTER_EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const page = (
    <div className="page">
      <Menu />
      <div className="page-wrapper">
        {children}
        {showFooter && <Footer />}
      </div>
    </div>
  );

  return (
    <TransitionProvider>
      {isMobile ? (
        page
      ) : (
        <ReactLenis root options={LENIS_DESKTOP}>
          <LenisScrollSync />
          {page}
        </ReactLenis>
      )}
    </TransitionProvider>
  );
}
