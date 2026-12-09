"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import Lenis from "lenis";

const PREFETCH_ROUTES = ["/", "/plan/new", "/plan/run", "/pricing"];

export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Snap scroll cleanly to top on route change so Lenis never lags behind
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [pathname]);

  // Warm up primary routes during idle time for instant client-side transitions
  useEffect(() => {
    const warm = () => {
      for (const route of PREFETCH_ROUTES) {
        if (route !== pathname) {
          router.prefetch(route);
        }
      }
    };
    const timer = window.setTimeout(warm, 250);
    return () => window.clearTimeout(timer);
  }, [pathname, router]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
