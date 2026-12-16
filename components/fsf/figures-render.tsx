import type { ReactNode } from "react";

const ink = "#f4f1e8";
const lime = "#c9f36e";
const cobalt = "#5b7cff";
const cyan = "#47c5fb";
const panel = "#0b0f0c";

type FigureProps = { captionId?: string; labels: { content: string; mask: string; result: string; output: string; theElement: string; primitives: string; textOnPath: string } };

const checker = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect width='16' height='16' fill='#5b7cff'/><rect width='8' height='8' fill='#c9f36e'/><rect x='8' y='8' width='8' height='8' fill='#c9f36e'/></svg>");

/** One tile per filter primitive; each filter is real SVG markup the browser renders here. */
const primitives: Array<{ name: string; body: ReactNode }> = [
  { name: "feGaussianBlur", body: <feGaussianBlur stdDeviation="4" /> },
  { name: "feColorMatrix", body: <feColorMatrix type="hueRotate" values="150" /> },
  { name: "feBlend", body: <><feOffset dx="9" dy="-7" result="shifted" /><feBlend in="SourceGraphic" in2="shifted" mode="screen" /></> },
  { name: "feComposite", body: <><feOffset dx="10" dy="8" result="shifted" /><feComposite in="SourceGraphic" in2="shifted" operator="arithmetic" k1="0" k2="1" k3="-0.7" k4="0" /></> },
  { name: "feMorphology", body: <feMorphology operator="dilate" radius="3" /> },
  { name: "feDisplacementMap", body: <><feTurbulence type="turbulence" baseFrequency="0.06" numOctaves="2" seed="3" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G" /></> },
  { name: "feDiffuseLighting", body: <><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bump" /><feDiffuseLighting in="bump" surfaceScale="5" diffuseConstant="1.1" lightingColor="#ffffff" result="light"><feDistantLight azimuth="225" elevation="40" /></feDiffuseLighting><feComposite in="light" in2="SourceAlpha" operator="in" result="lit" /><feBlend in="SourceGraphic" in2="lit" mode="multiply" /></> },
  { name: "feSpecularLighting", body: <><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bump" /><feSpecularLighting in="bump" surfaceScale="5" specularConstant="1" specularExponent="18" lightingColor="#ffffff" result="spec"><fePointLight x="40" y="20" z="80" /></feSpecularLighting><feComposite in="spec" in2="SourceAlpha" operator="in" result="shine" /><feComposite in="SourceGraphic" in2="shine" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" /></> },
  { name: "feConvolveMatrix", body: <feConvolveMatrix order="3" kernelMatrix="-2 -1 0 -1 1 1 0 1 2" /> },
  { name: "feTurbulence", body: <><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="7" result="noise" /><feComposite in="noise" in2="SourceAlpha" operator="in" /></> },
  { name: "feComponentTransfer", body: <feComponentTransfer><feFuncR type="table" tableValues="1 0" /><feFuncG type="table" tableValues="1 0" /><feFuncB type="table" tableValues="1 0" /></feComponentTransfer> },
  { name: "feOffset", body: <><feOffset in="SourceAlpha" dx="9" dy="9" result="shadow" /><feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge></> },
  { name: "feFlood", body: <><feFlood floodColor={cobalt} floodOpacity="0.55" result="flood" /><feMerge><feMergeNode in="flood" /><feMergeNode in="SourceGraphic" /></feMerge></> },
  { name: "feMerge", body: <><feGaussianBlur stdDeviation="6" result="glow" /><feMerge><feMergeNode in="glow" /><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge></> },
  { name: "feTile", body: <><feOffset in="SourceGraphic" dx="0" dy="0" x="58" y="40" width="26" height="26" result="cell" /><feTile in="cell" /></> },
  { name: "feDropShadow", body: <feDropShadow dx="5" dy="7" stdDeviation="3" floodColor="#000000" floodOpacity="0.7" /> },
  { name: "feImage", body: <><feImage href={checker} x="20" y="10" width="110" height="100" preserveAspectRatio="none" result="image" /><feComposite in="image" in2="SourceAlpha" operator="in" /></> },
];

function Sample() {
  return <g>
    <circle cx="62" cy="58" r="30" fill={lime} />
    <rect x="66" y="50" width="40" height="40" fill={cobalt} transform="rotate(12 86 70)" />
    <path d="M34 98h80" stroke={cyan} strokeWidth="4" strokeLinecap="round" />
  </g>;
}

export function FilterGallery({ captionId, labels }: FigureProps) {
  return <svg viewBox="0 0 960 560" className="fsf-figure" role="img" aria-labelledby={captionId}>
    <defs>{primitives.map((item, index) => <filter key={item.name} id={`gallery-${index}`} x="-25%" y="-25%" width="150%" height="150%" filterUnits="objectBoundingBox" colorInterpolationFilters="sRGB">{item.body}</filter>)}</defs>
    {primitives.map((item, index) => {
      const x = 12 + (index % 6) * 158;
      const y = 12 + Math.floor(index / 6) * 182;
      return <g key={item.name} transform={`translate(${x} ${y})`}>
        <rect width="150" height="132" fill={panel} stroke={ink} strokeOpacity="0.18" />
        <g transform="translate(12 6)" filter={`url(#gallery-${index})`}><Sample /></g>
        <text x="2" y="152" className="f-small">{item.name}</text>
        <text x="148" y="152" textAnchor="end" className="f-muted f-small">{String(index + 1).padStart(2, "0")}</text>
      </g>;
    })}
    <g transform={`translate(${12 + 5 * 158} ${12 + 2 * 182})`}>
      <rect width="150" height="132" fill={lime} />
      <text x="16" y="74" fill={panel} style={{ font: "400 40px var(--font-serif),Georgia,serif" }}>17/17</text>
      <text x="16" y="104" fill={panel} className="f-small">{labels.primitives}</text>
    </g>
  </svg>;
}

/** A drop-shadow graph wired by result names, and its live output. */
export function FilterGraph({ captionId, labels }: FigureProps) {
  const nodes = [
    { x: 24, y: 40, name: "SourceGraphic", sub: labels.theElement },
    { x: 24, y: 120, name: "feGaussianBlur", sub: "stdDeviation=6 → blur" },
    { x: 24, y: 200, name: "feOffset", sub: "in=blur dx=6 dy=8 → offset" },
    { x: 290, y: 120, name: "feFlood", sub: "flood-color → color" },
    { x: 290, y: 200, name: "feComposite", sub: "color in offset → shadow" },
    { x: 290, y: 280, name: "feMerge", sub: "shadow + SourceGraphic" },
  ];
  return <svg viewBox="0 0 960 360" className="fsf-figure" role="img" aria-labelledby={captionId} data-live="">
    <defs>
      <filter id="graph-shadow" x="-30%" y="-30%" width="170%" height="170%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur"><animate attributeName="stdDeviation" values="3;9;3" dur="4s" repeatCount="indefinite" /></feGaussianBlur>
        <feOffset in="blur" dx="6" dy="8" result="offset"><animate attributeName="dx" values="-8;10;-8" dur="6s" repeatCount="indefinite" /></feOffset>
        <feFlood floodColor={lime} floodOpacity="0.75" result="color" />
        <feComposite in="color" in2="offset" operator="in" result="shadow" />
        <feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    {nodes.map((node) => <g key={node.name}>
      <rect x={node.x} y={node.y} width="236" height="54" fill={panel} stroke={node.name === "feMerge" ? lime : ink} strokeOpacity={node.name === "feMerge" ? 0.9 : 0.45} />
      <text x={node.x + 12} y={node.y + 23} className={node.name === "SourceGraphic" ? "f-lime" : undefined}>{node.name}</text>
      <text x={node.x + 12} y={node.y + 42} className="f-muted f-small">{node.sub}</text>
    </g>)}
    <path className="f-flow" d="M142 94V120M142 174V200M260 227H290M408 174V200M260 67C470 67 560 120 560 200V307H526" fill="none" stroke={lime} strokeWidth="1.6" />
    <path className="f-flow" d="M408 254V280" fill="none" stroke={lime} strokeWidth="1.6" />
    <path d="M526 307H560" stroke={lime} strokeOpacity="0" />
    <rect x="610" y="40" width="326" height="294" fill={panel} stroke={ink} strokeOpacity="0.3" />
    <text x="626" y="64" className="f-muted f-small f-caps">{labels.output}</text>
    <g filter="url(#graph-shadow)">
      <rect x="690" y="110" width="110" height="110" rx="14" fill={cobalt} />
      <circle cx="830" cy="230" r="44" fill={cyan} />
      <text x="700" y="300" fill={ink} style={{ font: "400 44px var(--font-serif),Georgia,serif" }}>filter</text>
    </g>
  </svg>;
}

/** Luminance masking: bright parts of the mask keep the content, dark parts remove it. */
export function MaskFigure({ captionId, labels }: FigureProps) {
  return <svg viewBox="0 0 960 300" className="fsf-figure" role="img" aria-labelledby={captionId} data-live="">
    <defs>
      <linearGradient id="mask-content" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={cobalt} /><stop offset="0.5" stopColor={cyan} /><stop offset="1" stopColor={lime} /></linearGradient>
      <pattern id="mask-stripes" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="7" height="14" fill="#000" fillOpacity="0.35" /></pattern>
      <radialGradient id="mask-light"><stop offset="0" stopColor="#fff" /><stop offset="0.55" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#000" /></radialGradient>
      <g id="mask-shape"><rect width="230" height="200" fill="#000" /><circle cx="115" cy="100" r="84" fill="url(#mask-light)"><animate attributeName="cx" values="80;150;80" dur="5s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" /></circle></g>
      <mask id="mask-demo" maskUnits="userSpaceOnUse" x="0" y="0" width="230" height="200"><use href="#mask-shape" /></mask>
    </defs>
    <text x="40" y="40" className="f-muted f-small f-caps">{labels.content}</text>
    <g transform="translate(40 56)"><rect width="230" height="200" fill="url(#mask-content)" /><rect width="230" height="200" fill="url(#mask-stripes)" /></g>
    <text x="300" y="166" style={{ font: "400 40px var(--font-serif),Georgia,serif" }}>×</text>
    <text x="364" y="40" className="f-muted f-small f-caps">{labels.mask}</text>
    <g transform="translate(364 56)"><use href="#mask-shape" /><rect width="230" height="200" fill="none" stroke={ink} strokeOpacity="0.3" /></g>
    <text x="624" y="166" style={{ font: "400 40px var(--font-serif),Georgia,serif" }}>=</text>
    <text x="690" y="40" className="f-lime f-small f-caps">{labels.result}</text>
    <g transform="translate(690 56)"><rect width="230" height="200" fill="none" stroke={ink} strokeOpacity="0.3" /><g mask="url(#mask-demo)"><rect width="230" height="200" fill="url(#mask-content)" /><rect width="230" height="200" fill="url(#mask-stripes)" /></g></g>
  </svg>;
}

/** Glyphs placed by arc length along a path, each rotated to the tangent at its midpoint. */
export function TextPathFigure({ captionId, labels }: FigureProps) {
  const ticks = [60, 150, 240, 330, 420, 510, 600, 690];
  return <svg viewBox="0 0 960 280" className="fsf-figure" role="img" aria-labelledby={captionId} data-live="">
    <defs><path id="text-path-curve" d="M40 190C200 40 360 40 480 150S760 260 920 90" /></defs>
    <use href="#text-path-curve" fill="none" stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" />
    {ticks.map((offset) => <g key={offset}>
      <circle r="3" fill={lime}><animateMotion dur="1s" fill="freeze" keyPoints={`${offset / 1000};${offset / 1000}`} keyTimes="0;1" calcMode="linear"><mpath href="#text-path-curve" /></animateMotion></circle>
    </g>)}
    <text style={{ font: "500 30px var(--font-serif),Georgia,serif" }} fill={ink}>
      <textPath href="#text-path-curve" startOffset="40">
        {labels.textOnPath}
        <animate attributeName="startOffset" values="40;180;40" dur="8s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
      </textPath>
    </text>
    <text x="40" y="250" className="f-muted f-small">startOffset · getPointAtLength(s) · rotate = tangent angle</text>
  </svg>;
}
