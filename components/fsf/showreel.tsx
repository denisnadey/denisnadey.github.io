import { showreelShapes } from "./geometry";

const cx = 320;
const cy = 236;
const morph = [...showreelShapes, showreelShapes[0]].join(";");
const morphTimes = "0;0.25;0.5;0.75;1";
const morphSplines = Array(4).fill("0.65 0 0.35 1").join(";");
const ringText = "SMIL · CSS @KEYFRAMES · PATH MORPHING · MOTION PATH · MASK · FEGAUSSIANBLUR · TEXTPATH · ONE SVG FILE · ";

/** Leader-line labels shown in X-ray mode: what animates each part of the scene. */
const xray = [
  { x: 446, y: 66, tx: 384, ty: 150, text: "<animate attributeName=\"d\">" },
  { x: 476, y: 390, tx: 528, ty: 300, text: "<animateMotion rotate=\"auto\">" },
  { x: 40, y: 138, tx: 188, ty: 196, text: "@keyframes stroke-dashoffset" },
  { x: 40, y: 98, tx: 170, ty: 128, text: "<textPath> + <animateTransform>" },
  { x: 244, y: 404, tx: 300, ty: 300, text: "<mask> · luminance" },
  { x: 476, y: 430, tx: 540, ty: 318, text: "filter: feGaussianBlur" },
  { x: 40, y: 380, tx: 76, ty: 414, text: "@keyframes transform" },
];

/**
 * The hub's live scene. Every animation repeats within 24 s, so the controls can seek anywhere and loop.
 * Pure SVG: SMIL for morphing, motion, rotation and the sweep; CSS for the ring and the bars.
 */
export function Showreel({ id, labelledBy = "fsf-stage-caption" }: { id: string; labelledBy?: string }) {
  return <svg id={id} className="fsf-showreel" viewBox="0 0 640 480" role="img" aria-labelledby={labelledBy} data-live="" data-still="4.2">
    <defs>
      <pattern id={`${id}-grid`} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#f4f1e8" strokeOpacity="0.07" /></pattern>
      <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3f5bff" /><stop offset="1" stopColor="#47c5fb" /></linearGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#47c5fb" stopOpacity="0.34" /><stop offset="0.6" stopColor="#3f5bff" stopOpacity="0.1" /><stop offset="1" stopColor="#3f5bff" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="480">
        <path d={showreelShapes[0]} fill="#fff"><animate attributeName="d" dur="12s" repeatCount="indefinite" values={morph} keyTimes={morphTimes} calcMode="spline" keySplines={morphSplines} /></path>
      </mask>
      <filter id={`${id}-glow`} x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="3.5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <path id={`${id}-text-ring`} d={`M${cx} ${cy - 168}a168 168 0 1 1 0 336a168 168 0 1 1 0-336`} />
      <path id={`${id}-orbit`} d={`M${cx - 236} ${cy}A236 84 0 1 1 ${cx + 236} ${cy}A236 84 0 1 1 ${cx - 236} ${cy}`} />
    </defs>

    <rect width="640" height="480" fill={`url(#${id}-grid)`} />
    <g className="sr-axes" stroke="#f4f1e8" strokeOpacity="0.16" strokeWidth="1">
      <path d={`M${cx} 24V448M24 ${cy}H616`} strokeDasharray="2 6" />
      <path d="M24 24h14M24 24v14M616 24h-14M616 24v14M24 456h14M24 456v-14M616 456h-14M616 456v-14" strokeOpacity="0.45" />
    </g>

    <circle cx={cx} cy={cy} r="176" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" /></circle>

    <g className="sr-text">
      <animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`-360 ${cx} ${cy}`} dur="24s" repeatCount="indefinite" />
      <text><textPath href={`#${id}-text-ring`} textLength="1050" lengthAdjust="spacing">{ringText}</textPath></text>
    </g>

    <circle className="sr-ring" cx={cx} cy={cy} r="132" fill="none" stroke="#c9f36e" strokeWidth="1.5" strokeLinecap="round" />

    <g>
      <animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`360 ${cx} ${cy}`} dur="24s" repeatCount="indefinite" />
      <path d={showreelShapes[0]} fill={`url(#${id}-fill)`}><animate attributeName="d" dur="12s" repeatCount="indefinite" values={morph} keyTimes={morphTimes} calcMode="spline" keySplines={morphSplines} /></path>
      <g mask={`url(#${id}-mask)`}>
        <rect x={cx - 60} y={cy - 130} width="120" height="260" fill={`url(#${id}-sheen)`}><animateTransform attributeName="transform" type="translate" values="-230 0;230 0;230 0" keyTimes="0;0.55;1" dur="4s" repeatCount="indefinite" calcMode="spline" keySplines="0.55 0 0.45 1;0 0 1 1" /></rect>
      </g>
      <circle cx={cx} cy={cy} r="5" fill="#0b0f0c" fillOpacity="0.55" />
    </g>

    <g transform={`rotate(-12 ${cx} ${cy})`}>
      <use href={`#${id}-orbit`} fill="none" stroke="#f4f1e8" strokeOpacity="0.28" strokeDasharray="1 7" strokeLinecap="round" />
      {[0.36, 0.24, 0.12].map((offset, index) => <circle key={offset} r={1.6 + index * 0.6} fill="#c9f36e" fillOpacity={0.18 + index * 0.16}><animateMotion dur="6s" begin={`-${offset}s`} repeatCount="indefinite"><mpath href={`#${id}-orbit`} /></animateMotion></circle>)}
      <path d="M9 0L-6-5.5L-2.5 0L-6 5.5Z" fill="#c9f36e" filter={`url(#${id}-glow)`}><animateMotion dur="6s" repeatCount="indefinite" rotate="auto"><mpath href={`#${id}-orbit`} /></animateMotion></path>
    </g>

    <g className="sr-bars" fill="#f4f1e8" fillOpacity="0.8">
      {[0, 1, 2, 3, 4, 5, 6].map((index) => <rect key={index} className="sr-bar" x={40 + index * 11} y="406" width="6" height="38" style={{ animationDelay: `${-index * 0.21}s` }} />)}
    </g>

    <g className="sr-hud">
      <text x="40" y="42">full_svg_flutter</text>
      <text x="40" y="60" data-clock="">t = 00.00s  ×1.0 ▸</text>
      <text x="600" y="42" textAnchor="end">one .svg · SMIL + CSS</text>
      <text x="600" y="456" textAnchor="end">no WebView · no Lottie</text>
    </g>

    <g className="sr-xray" aria-hidden="true">
      {xray.map((label) => {
        const width = label.text.length * 6.6 + 12;
        const x = Math.min(label.x, 612 - width);
        const anchor = label.tx < x ? x - 6 : label.tx > x + width ? x + width - 6 : label.tx;
        return <g key={label.text}>
          <path d={`M${anchor} ${label.y + (label.ty > label.y ? 6 : -16)}L${label.tx} ${label.ty}`} stroke="#c9f36e" strokeWidth="1" strokeDasharray="3 3" fill="none" />
          <circle cx={label.tx} cy={label.ty} r="3" fill="#c9f36e" />
          <rect x={x - 6} y={label.y - 16} width={width} height="22" fill="#0b0f0c" stroke="#c9f36e" strokeOpacity="0.7" />
          <text x={x} y={label.y}>{label.text}</text>
        </g>;
      })}
    </g>
  </svg>;
}
