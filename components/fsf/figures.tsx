import type { ReactNode } from "react";
import type { Locale } from "@/content";
import { getFsfCopy } from "@/content/fsf";
import { morphCircle, morphCirclePoints, morphTriangle, morphTrianglePoints } from "./geometry";
import { FilterGallery, FilterGraph, MaskFigure, TextPathFigure } from "./figures-render";
import { Showreel } from "./showreel";
import { ShowreelControls } from "./showreel-controls";

export { MiniDemo } from "./mini-demos";

const ink = "#f4f1e8";
const lime = "#c9f36e";
const cobalt = "#5b7cff";
const cyan = "#47c5fb";
const panel = "#0b0f0c";

type FigureLabels = ReturnType<typeof getFsfCopy>["figures"];
type FigureProps = { captionId?: string; labels: FigureLabels };
const svgProps = (captionId: string | undefined, viewBox: string, live = true) => ({
  viewBox,
  className: "fsf-figure",
  role: "img" as const,
  "aria-labelledby": captionId,
  ...(live ? { "data-live": "" } : {}),
});

function Box({ x, y, w, h, title, sub, accent = false }: { x: number; y: number; w: number; h: number; title: string; sub?: string; accent?: boolean }) {
  return <g>
    <rect x={x} y={y} width={w} height={h} fill={panel} stroke={accent ? lime : ink} strokeOpacity={accent ? 0.9 : 0.45} />
    <text x={x + 12} y={y + (sub ? h / 2 - 4 : h / 2 + 4)} className={accent ? "f-lime" : undefined}>{title}</text>
    {sub ? <text x={x + 12} y={y + h / 2 + 14} className="f-muted f-small">{sub}</text> : null}
  </g>;
}

/** From bytes to pixels: the parse-once stages and the per-frame loop. */
export function PipelineFigure({ captionId, labels }: FigureProps) {
  const once = [
    { title: ".svg", sub: "asset · network · bytes" },
    { title: "SvgDocument", sub: "package:xml · SvgParser" },
    { title: "SmilAnimation[]", sub: "SMIL + CSS @keyframes" },
    { title: "SvgTimeline", sub: "begins · syncbase · length" },
  ];
  const frame = [
    { title: "Clock", sub: "AnimationController" },
    { title: "timeline.seek(t)", sub: "animated values" },
    { title: "AnimatedSvgPainter", sub: "cascade · layers · filters" },
    { title: "Canvas", sub: "Skia / Impeller" },
  ];
  return <div className="fsf-figure-pair">
    <svg {...svgProps(captionId, "0 0 960 340")} className="fsf-figure is-wide">
      <text x="24" y="36" className="f-muted f-small f-caps">{labels.once}</text>
      <text x="24" y="196" className="f-muted f-small f-caps">{labels.everyFrame}</text>
      {once.map((stage, index) => <g key={stage.title}>
        <Box x={24 + index * 232} y={52} w={204} h={64} title={stage.title} sub={stage.sub} accent={index === 1} />
        {index < once.length - 1 ? <path className="f-flow" d={`M${228 + index * 232} 84H${256 + index * 232}`} stroke={lime} strokeWidth="2" /> : null}
      </g>)}
      <path className="f-flow" d="M822 116V150H126V212" fill="none" stroke={lime} strokeWidth="2" />
      {frame.map((stage, index) => <g key={stage.title}>
        <Box x={24 + index * 232} y={212} w={204} h={64} title={stage.title} sub={stage.sub} accent={index === 0} />
        {index < frame.length - 1 ? <path className="f-flow" d={`M${228 + index * 232} 244H${256 + index * 232}`} stroke={lime} strokeWidth="2" /> : null}
      </g>)}
      <path id="pipeline-loop" d="M822 276V306H126V276" fill="none" stroke={ink} strokeOpacity="0.35" strokeDasharray="2 6" />
      <circle r="5" fill={lime}><animateMotion dur="2.4s" repeatCount="indefinite"><mpath href="#pipeline-loop" /></animateMotion></circle>
      <text x="440" y="328" className="f-muted f-small">{labels.nextVsync}</text>
      <path d="M358 116V138" stroke={cyan} strokeDasharray="3 3" />
      <text x="370" y="136" className="f-small" fill={cyan}>QuickJS → setAttribute ({labels.scriptOnly})</text>
    </svg>
    <svg {...svgProps(captionId, "0 0 360 860")} className="fsf-figure is-narrow">
      <text x="24" y="34" className="f-muted f-small f-caps">{labels.once}</text>
      {once.map((stage, index) => <g key={stage.title}>
        <Box x={24} y={48 + index * 92} w={312} h={64} title={stage.title} sub={stage.sub} accent={index === 1} />
        {index < once.length - 1 ? <path className="f-flow" d={`M180 ${112 + index * 92}V${140 + index * 92}`} stroke={lime} strokeWidth="2" /> : null}
      </g>)}
      <path className="f-flow" d="M180 388V446" stroke={lime} strokeWidth="2" />
      <text x="24" y="432" className="f-muted f-small f-caps">{labels.everyFrame}</text>
      {frame.map((stage, index) => <g key={stage.title}>
        <Box x={24} y={446 + index * 92} w={312} h={64} title={stage.title} sub={stage.sub} accent={index === 0} />
        {index < frame.length - 1 ? <path className="f-flow" d={`M180 ${510 + index * 92}V${538 + index * 92}`} stroke={lime} strokeWidth="2" /> : null}
      </g>)}
      <path id="pipeline-loop-narrow" d="M336 754H350V478H336" fill="none" stroke={ink} strokeOpacity="0.35" strokeDasharray="2 6" />
      <circle r="4" fill={lime}><animateMotion dur="2.4s" repeatCount="indefinite"><mpath href="#pipeline-loop-narrow" /></animateMotion></circle>
      <text x="24" y="800" className="f-small" fill={cyan}>QuickJS → setAttribute</text>
      <text x="24" y="820" className="f-small" fill={cyan}>{labels.scriptOnly}</text>
    </svg>
  </div>;
}

/** FSvgPicture looks for animation before it chooses a renderer. */
function RoutingFigure({ captionId, labels }: FigureProps) {
  const markers = ["<animate", "<animateTransform", "<animateMotion", "<set", "<animateColor", "@keyframes", "animation-*", "transition-*"];
  return <svg {...svgProps(captionId, "0 0 960 300")}>
    <Box x={24} y={118} w={200} h={64} title="FSvgPicture" sub=".asset · .network · .string" accent />
    <path className="f-flow" d="M224 150H300" stroke={lime} strokeWidth="2" />
    <rect x="300" y="60" width="250" height="180" fill={panel} stroke={ink} strokeOpacity="0.45" />
    <text x="316" y="86" className="f-lime f-small">AnimationDetector</text>
    {markers.map((marker, index) => <text key={marker} x={316 + (index % 2) * 124} y={116 + Math.floor(index / 2) * 30} className="f-small">{marker}</text>)}
    <path className="f-flow" d="M550 120C610 120 610 72 670 72" fill="none" stroke={ink} strokeOpacity="0.6" strokeWidth="2" />
    <path className="f-flow" d="M550 180C610 180 610 228 670 228" fill="none" stroke={lime} strokeWidth="2" />
    <text x="580" y="88" className="f-muted f-small">{labels.none}</text>
    <text x="580" y="222" className="f-lime f-small">{labels.found}</text>
    <Box x={670} y={40} w={266} h={64} title="SvgPicture" sub="painted once · RepaintBoundary" />
    <Box x={670} y={196} w={266} h={64} title="AnimatedSvgPicture" sub="Ticker · timeline · controller" accent />
  </svg>;
}

/** SMIL intervals: a fill="freeze", a syncbase begin with two repeats, an event begin. */
function TimelineFigure({ captionId, labels }: FigureProps) {
  const x0 = 170;
  const unit = 104;
  const at = (seconds: number) => x0 + seconds * unit;
  const rows = [
    { label: "#fade", attrs: "begin=\"0s\" dur=\"2s\" fill=\"freeze\"", bars: [[0, 2]], freeze: [2, 7] },
    { label: "#slide", attrs: "begin=\"fade.end+0.5s\" repeatCount=\"2\"", bars: [[2.5, 4], [4, 5.5]] },
    { label: "#pulse", attrs: "begin=\"click\" dur=\"1s\"", bars: [[3.2, 4.2]] },
  ];
  return <svg {...svgProps(captionId, "0 0 960 330")}>
    <defs><pattern id="tl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill={lime} fillOpacity="0.45" /></pattern></defs>
    {Array.from({ length: 8 }, (_, second) => <g key={second}>
      <path d={`M${at(second)} 46V278`} stroke={ink} strokeOpacity={second ? 0.1 : 0.35} />
      <text x={at(second) - 8} y="300" className="f-muted f-small">{second}s</text>
    </g>)}
    {rows.map((row, index) => {
      const y = 64 + index * 76;
      return <g key={row.label}>
        <text x="24" y={y + 18} className="f-lime">{row.label}</text>
        <text x={x0} y={y + 50} className="f-muted f-small">{row.attrs}</text>
        {row.freeze ? <rect x={at(row.freeze[0])} y={y + 4} width={at(row.freeze[1]) - at(row.freeze[0])} height="28" fill="url(#tl-hatch)" /> : null}
        {row.bars.map(([start, end], bar) => <rect key={bar} x={at(start)} y={y + 4} width={at(end) - at(start) - 2} height="28" fill={index === 1 ? cobalt : index === 2 ? cyan : lime} fillOpacity={bar ? 0.65 : 0.95} />)}
        <text x={at(row.bars[0][0]) + 8} y={y + 23} fill={panel} className="f-small">{row.label === "#slide" ? labels.repeat.replace("{n}", "1") : row.label === "#pulse" ? "1s" : "2s"}</text>
        {row.label === "#slide" ? <text x={at(4) + 8} y={y + 23} fill={panel} className="f-small">{labels.repeat.replace("{n}", "2")}</text> : null}
      </g>;
    })}
    <path d={`M${at(2)} 100C${at(2)} 130 ${at(2.5)} 112 ${at(2.5)} 140`} fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 3" />
    <text x={at(2) - 44} y="128" className="f-small">+0.5s</text>
    <path d={`M${at(3.2)} 218l-6-12h12z`} fill={cyan} />
    <text x={at(3.2) + 10} y="216" className="f-small" fill={cyan}>{labels.click}</text>
    <g>
      <path d={`M${x0} 46V278`} stroke={lime} strokeWidth="2" />
      <circle cx={x0} cy="46" r="4" fill={lime} />
      <animateTransform attributeName="transform" type="translate" from="0 0" to={`${unit * 7} 0`} dur="7s" repeatCount="indefinite" />
    </g>
  </svg>;
}

/** The dot in each panel is animated by the browser with the calcMode the panel describes. */
function CalcModesFigure({ captionId }: FigureProps) {
  const panels = [
    { mode: "linear", curve: "M0 100L50 80L100 0", values: "100;80;0", extra: { calcMode: "linear", keyTimes: "0;0.5;1" } },
    { mode: "paced", curve: "M0 100L100 0", values: "100;80;0", extra: { calcMode: "paced" } },
    { mode: "spline", curve: "M0 100C42 100 58 0 100 0", values: "100;0", extra: { calcMode: "spline", keyTimes: "0;1", keySplines: "0.42 0 0.58 1" } },
    { mode: "discrete", curve: "M0 100H33.3V60H66.6V0H100", values: "100;60;0", extra: { calcMode: "discrete", keyTimes: "0;0.333;0.666" } },
  ];
  return <svg {...svgProps(captionId, "0 0 960 300")}>
    {panels.map((item, index) => {
      const ox = 36 + index * 232;
      const oy = 60;
      return <g key={item.mode}>
        <text x={ox} y="36" className="f-lime">calcMode=&quot;{item.mode}&quot;</text>
        <rect x={ox} y={oy} width="180" height="180" fill={panel} stroke={ink} strokeOpacity="0.3" />
        <g transform={`translate(${ox + 20} ${oy + 30}) scale(1.4 1.2)`}>
          <path d={item.curve} fill="none" stroke={ink} strokeOpacity="0.5" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </g>
        <circle cx={ox + 20} cy={oy + 150} r="6" fill={index % 2 ? cyan : lime}>
          <animate attributeName="cx" values={`${ox + 20};${ox + 160}`} dur="3s" repeatCount="indefinite" />
          <animate attributeName="cy" values={item.values.split(";").map((value) => String(oy + 30 + Number(value) * 1.2)).join(";")} dur="3s" repeatCount="indefinite" {...item.extra} />
        </circle>
        <text x={ox} y="268" className="f-muted f-small">values=&quot;{item.values.replace(/;/g, "; ")}&quot;</text>
      </g>;
    })}
  </svg>;
}

/** Paths interpolate point by point only when their commands line up; otherwise they swap at the halfway point, as in Chrome. */
function MorphFigure({ captionId, labels }: FigureProps) {
  const pairs = morphTrianglePoints.map((point, index) => [point, morphCirclePoints[index]] as const);
  const triangle = "M150 54L233 198L67 198Z";
  const circle = "M150 66A84 84 0 0 1 150 234A84 84 0 0 1 150 66Z";
  return <svg {...svgProps(captionId, "0 0 960 340")}>
    <text x="24" y="34" className="f-lime f-small">12 × C  ↔  12 × C</text>
    <g transform="translate(0 24)">
      <path d={morphTriangle} fill="none" stroke={cobalt} strokeOpacity="0.6" />
      <path d={morphCircle} fill="none" stroke={cyan} strokeOpacity="0.6" />
      {pairs.map(([[ax, ay], [bx, by]], index) => <path key={index} d={`M${ax} ${ay}L${bx} ${by}`} stroke={lime} strokeOpacity="0.8" strokeDasharray="2 3" />)}
      {morphTrianglePoints.map(([x, y], index) => <circle key={`a${index}`} cx={x} cy={y} r="3" fill={cobalt} />)}
      {morphCirclePoints.map(([x, y], index) => <circle key={`b${index}`} cx={x} cy={y} r="3" fill={cyan} />)}
    </g>
    <text x="352" y="34" className="f-lime f-small">lerp(a, b, t)</text>
    <g transform="translate(330 24)">
      <path d={morphTriangle} fill={cobalt} fillOpacity="0.85" stroke={cyan} strokeWidth="2">
        <animate attributeName="d" values={`${morphTriangle};${morphCircle};${morphTriangle}`} dur="4s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.65 0 0.35 1;0.65 0 0.35 1" />
      </path>
    </g>
    <text x="682" y="34" className="f-muted f-small">M L L Z  ↔  M A A Z</text>
    <g transform="translate(660 24)">
      <path d={triangle} fill={ink} fillOpacity="0.14" stroke={ink} strokeOpacity="0.6" strokeWidth="2">
        <animate attributeName="d" values={`${triangle};${circle}`} dur="2s" repeatCount="indefinite" />
      </path>
      <text x="64" y="292" className="f-muted f-small">{labels.swap}</text>
    </g>
  </svg>;
}

/** Script, bridge, and the DOM the painter reads. */
function JsBridgeFigure({ captionId }: FigureProps) {
  const toDart = ["getElementById('dot')", "setAttribute('cx', 72)", "style.opacity = 0.5"];
  const toJs = ["requestAnimationFrame(cb)", "getPointAtLength(d)", "dispatchEvent('click')"];
  return <svg {...svgProps(captionId, "0 0 960 340")}>
    <rect x="24" y="40" width="300" height="260" fill={panel} stroke={ink} strokeOpacity="0.45" />
    <text x="40" y="66" className="f-lime">QuickJS-NG</text>
    <text x="40" y="86" className="f-muted f-small">quickjs_engine · sandbox</text>
    {["let t = 0;", "function tick(now) {", "  t += 0.05;", "  dot.setAttribute('cx',", "    50 + Math.cos(t) * 30);", "  requestAnimationFrame(tick);", "}"].map((line, index) => <text key={line} x="40" y={124 + index * 22} className="f-small">{line}</text>)}
    <rect x="636" y="40" width="300" height="260" fill={panel} stroke={lime} strokeOpacity="0.8" />
    <text x="652" y="66" className="f-lime">Flutter</text>
    <text x="652" y="86" className="f-muted f-small">Dart · SVG DOM · painter</text>
    <Box x={652} y={110} w={268} h={48} title="SvgDocument" sub="attributes updated" />
    <Box x={652} y={176} w={268} h={48} title="Painter" sub="next frame repaints" />
    <Box x={652} y={242} w={268} h={44} title="Ticker" sub="drives rAF callbacks" />
    {toDart.map((call, index) => {
      const y = 106 + index * 34;
      return <g key={call}>
        <path id={`bridge-out-${index}`} d={`M330 ${y}H630`} stroke={lime} strokeOpacity="0.55" strokeDasharray="2 5" />
        <text x="344" y={y - 6} className="f-small">{call} →</text>
        <rect width="10" height="6" y="-3" fill={lime}><animateMotion dur="2.4s" begin={`${index * 0.4}s`} repeatCount="indefinite"><mpath href={`#bridge-out-${index}`} /></animateMotion></rect>
      </g>;
    })}
    {toJs.map((call, index) => {
      const y = 214 + index * 34;
      return <g key={call}>
        <path id={`bridge-in-${index}`} d={`M630 ${y}H330`} stroke={cyan} strokeOpacity="0.55" strokeDasharray="2 5" />
        <text x="344" y={y - 6} className="f-small" fill={cyan}>← {call}</text>
        <rect width="10" height="6" y="-3" fill={cyan}><animateMotion dur="2.4s" begin={`${1.2 + index * 0.4}s`} repeatCount="indefinite"><mpath href={`#bridge-in-${index}`} /></animateMotion></rect>
      </g>;
    })}
  </svg>;
}

/** Schematic of the FullSVG inspector panes, not a screenshot. */
function DevtoolsFigure({ captionId }: FigureProps) {
  const tree = ["<svg> n1", "  <defs> n2", "  <g #scene> n5", "    <path #blob> n6", "      <animate d> n7", "    <circle #dot> n8", "  <text> n9"];
  return <svg {...svgProps(captionId, "0 0 960 380", false)}>
    <rect x="16" y="16" width="928" height="348" fill={panel} stroke={ink} strokeOpacity="0.4" />
    <rect x="16" y="16" width="928" height="34" fill={ink} fillOpacity="0.06" />
    <text x="32" y="38" className="f-lime">FullSVG</text>
    <text x="104" y="38" className="f-muted f-small">full_svg_flutter · DevTools extension</text>
    <path d="M250 50V316M560 50V316" stroke={ink} strokeOpacity="0.25" />
    <text x="32" y="74" className="f-muted f-small">INSTANCES</text>
    {["svg-1 · hero.svg · playing · 42 nodes", "svg-2 · icon.svg · static · 6", "svg-3 · hero.svg · paused · 42"].map((row, index) => <g key={row}>
      {index === 0 ? <rect x="24" y={84} width="218" height="26" fill={lime} fillOpacity="0.16" /> : null}
      <text x="32" y={102 + index * 30} className="f-small">{row.length > 30 ? `${row.slice(0, 30)}…` : row}</text>
    </g>)}
    <text x="266" y="74" className="f-muted f-small">DOM</text>
    {tree.map((row, index) => <g key={row}>
      {index === 3 ? <rect x="258" y={84 + index * 26} width="294" height="24" fill={cobalt} fillOpacity="0.3" /> : null}
      <text x="266" y={101 + index * 26} className="f-small" xmlSpace="preserve">{row}</text>
    </g>)}
    <text x="576" y="74" className="f-muted f-small">NODE n6 · path#blob</text>
    {[["d", "M80 16C82 16…", "animated"], ["fill", "url(#fill)", ""], ["transform", "rotate(132 320 236)", "animated"], ["class", "blob", ""]].map(([name, value, state], index) => <g key={name}>
      <text x="576" y={104 + index * 28} className="f-muted f-small">{name}</text>
      <text x="664" y={104 + index * 28} className="f-small">{value}</text>
      {state ? <text x="860" y={104 + index * 28} className="f-lime f-small">{state}</text> : null}
    </g>)}
    <text x="576" y="236" className="f-muted f-small">STATS</text>
    <text x="576" y="258" className="f-small">nodes 42 · animations 9 · active 6</text>
    <text x="576" y="278" className="f-small">filters 2 · masks 1 · gradients 3 · js no</text>
    <path d="M16 316H944" stroke={ink} strokeOpacity="0.25" />
    {["▶", "❚❚", "⟲"].map((icon, index) => <text key={icon} x={36 + index * 40} y="346" className={index === 1 ? "f-lime" : undefined}>{icon}</text>)}
    <path d="M170 340H700" stroke={ink} strokeOpacity="0.3" strokeWidth="3" />
    <path d="M170 340H420" stroke={lime} strokeWidth="3" />
    <circle cx="420" cy="340" r="7" fill={lime} />
    {["0.25×", "0.5×", "1×", "2×"].map((rate, index) => <text key={rate} x={730 + index * 52} y="346" className={rate === "1×" ? "f-lime f-small" : "f-muted f-small"}>{rate}</text>)}
  </svg>;
}

const figures: Record<string, (props: FigureProps) => ReactNode> = {
  pipeline: PipelineFigure,
  routing: RoutingFigure,
  timeline: TimelineFigure,
  "calc-modes": CalcModesFigure,
  morph: MorphFigure,
  "js-bridge": JsBridgeFigure,
  devtools: DevtoolsFigure,
  "filter-graph": FilterGraph,
  "filter-gallery": FilterGallery,
  mask: MaskFigure,
  "text-path": TextPathFigure,
};

export const figureNames = [...Object.keys(figures), "showreel"];

export function GuideFigure({ name, captionId, locale }: { name: string; captionId: string; locale: Locale }) {
  if (name === "showreel") {
    return <div className="fsf-stage fsf-stage-inline"><Showreel id={`${captionId}-svg`} labelledBy={captionId} /><ShowreelControls target={`${captionId}-svg`} labels={getFsfCopy(locale).demo} /></div>;
  }
  const Figure = figures[name];
  if (!Figure) throw new Error(`Unknown figure "${name}"`);
  return <Figure captionId={captionId} labels={getFsfCopy(locale).figures} />;
}
