"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Labels = { play: string; pause: string; restart: string; reverse: string; forward: string; speed: string; seek: string; xray: string; xrayHint: string; apiLabel: string; reducedMotion: string };

/** Every animation in the showreel repeats within this loop, so any time in [0, LOOP) is a valid frame. */
const LOOP = 24;
const rates = [0.5, 1, 2] as const;
const reducedQuery = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(reducedQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function dartDuration(seconds: number) {
  return `const Duration(milliseconds: ${Math.round(seconds * 1000)})`;
}

/**
 * Drives the showreel the way AnimatedSvgController drives a renderer: one deterministic clock that
 * the SVG's SMIL timeline and its CSS animations are both seeked to on every frame.
 */
export function ShowreelControls({ target, labels }: { target: string; labels: Labels }) {
  // Reduced motion starts the scene paused on a still frame until the visitor presses Play.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
  const [chosen, setPlaying] = useState<boolean | null>(null);
  const playing = chosen ?? !reduced;
  const [rate, setRate] = useState<(typeof rates)[number]>(1);
  const [reversed, setReversed] = useState(false);
  const [xray, setXray] = useState(false);
  const [lastCall, setCall] = useState<string | null>(null);
  const call = lastCall ?? (playing ? "controller.resume();" : "controller.pause();");
  const time = useRef(0);
  const state = useRef({ playing: true, rate: 1, reversed: false, visible: true });

  useEffect(() => {
    state.current.playing = playing;
  }, [playing]);
  const slider = useRef<HTMLInputElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const animations = useRef<Animation[]>([]);
  const draw = useRef<() => void>(() => {});

  useEffect(() => {
    const svg = document.getElementById(target) as SVGSVGElement | null;
    if (!svg) return;
    svgRef.current = svg;
    svg.dataset.controlled = "true";
    svg.pauseAnimations();
    const collect = () => {
      animations.current = typeof svg.getAnimations === "function" ? svg.getAnimations({ subtree: true }) : [];
      for (const animation of animations.current) animation.pause();
    };
    collect();
    const clock = svg.querySelector<SVGTextElement>("[data-clock]");
    draw.current = () => {
      const t = time.current;
      svg.setCurrentTime(t);
      for (const animation of animations.current) animation.currentTime = t * 1000;
      if (slider.current && document.activeElement !== slider.current) slider.current.value = String(t);
      if (clock) clock.textContent = `t = ${t.toFixed(2).padStart(5, "0")}s  ×${state.current.rate.toFixed(1)}${state.current.reversed ? " ◂" : " ▸"}`;
    };
    if (window.matchMedia(reducedQuery).matches) {
      time.current = 4.2;
      state.current.playing = false;
    }
    draw.current();
    const observer = new IntersectionObserver(([entry]) => { state.current.visible = entry.isIntersecting; }, { rootMargin: "120px 0px" });
    observer.observe(svg);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { playing: running, visible, rate: speed, reversed: backwards } = state.current;
      if (running && visible) {
        time.current = (((time.current + dt * speed * (backwards ? -1 : 1)) % LOOP) + LOOP) % LOOP;
        draw.current();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const recollect = () => { collect(); draw.current(); };
    svg.addEventListener("fsf:restyle", recollect);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      svg.removeEventListener("fsf:restyle", recollect);
      delete svg.dataset.controlled;
    };
  }, [target]);

  function togglePlay() {
    const next = !playing;
    state.current.playing = next;
    setPlaying(next);
    setCall(next ? "controller.resume();" : "controller.pause();");
  }
  function restart() {
    time.current = 0;
    state.current.playing = true;
    setPlaying(true);
    draw.current();
    setCall("controller.restart();");
  }
  function toggleDirection() {
    const next = !state.current.reversed;
    state.current.reversed = next;
    setReversed(next);
    draw.current();
    setCall(next ? "controller.reverse();" : "controller.forward();");
  }
  function changeRate(value: (typeof rates)[number]) {
    state.current.rate = value;
    setRate(value);
    draw.current();
    setCall(`controller.setPlaybackRate(${value.toFixed(1)});`);
  }
  function seek(value: number) {
    time.current = value;
    draw.current();
    setCall(`controller.seek(${dartDuration(value)});`);
  }
  function toggleXray() {
    const next = !xray;
    setXray(next);
    svgRef.current?.classList.toggle("is-xray", next);
    svgRef.current?.dispatchEvent(new Event("fsf:restyle"));
  }

  return <div className="fsf-controls">
    <div className="fsf-controls-row">
      <button type="button" className="fsf-control is-primary" onClick={togglePlay} aria-pressed={!playing}>{playing ? labels.pause : labels.play}</button>
      <button type="button" className="fsf-control" onClick={restart}>{labels.restart}</button>
      <button type="button" className="fsf-control" onClick={toggleDirection} aria-pressed={reversed}>{reversed ? labels.forward : labels.reverse}</button>
      <span className="fsf-rate" role="group" aria-label={labels.speed}>
        {rates.map((value) => <button type="button" key={value} className="fsf-control" aria-pressed={rate === value} onClick={() => changeRate(value)}>{value}×</button>)}
      </span>
      <button type="button" className="fsf-control" onClick={toggleXray} aria-pressed={xray} title={labels.xrayHint}>{labels.xray}</button>
    </div>
    <label className="fsf-seek"><span className="sr-only">{labels.seek}</span><input ref={slider} type="range" min={0} max={LOOP} step={0.01} defaultValue={0} onInput={(event) => seek(Number(event.currentTarget.value))} /></label>
    <p className="fsf-api"><span>{labels.apiLabel}</span><output aria-live="polite"><code>{call}</code></output></p>
    {reduced && !playing ? <p className="fsf-reduced">{labels.reducedMotion}</p> : null}
  </div>;
}
