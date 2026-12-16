"use client";

import { useEffect } from "react";

/**
 * Runs the page's live SVG illustrations only while they are on screen, and keeps them still when the
 * visitor asks for reduced motion. SMIL is paused through the SVG timeline API; CSS animations follow
 * the `is-paused` class. An SVG marked `data-controlled` keeps its own clock (the hub's showreel).
 */
export function LiveSvg() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const svgs = Array.from(document.querySelectorAll<SVGSVGElement>("svg[data-live]"));
    const visible = new Map<SVGSVGElement, boolean>();
    const apply = () => {
      for (const svg of svgs) {
        if (svg.dataset.controlled === "true") continue;
        const run = !reduce.matches && visible.get(svg) === true;
        if (run) svg.unpauseAnimations();
        else {
          svg.pauseAnimations();
          if (reduce.matches && svg.dataset.still) svg.setCurrentTime(Number(svg.dataset.still));
        }
        svg.classList.toggle("is-paused", !run);
      }
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) visible.set(entry.target as SVGSVGElement, entry.isIntersecting);
      apply();
    }, { rootMargin: "160px 0px" });
    for (const svg of svgs) observer.observe(svg);
    reduce.addEventListener("change", apply);
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", apply);
    };
  }, []);
  return null;
}
