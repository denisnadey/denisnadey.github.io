import { miniShapes } from "./geometry";

const ink = "#f4f1e8";
const lime = "#c9f36e";
const cobalt = "#5b7cff";
const cyan = "#47c5fb";
const morph = [...miniShapes, miniShapes[0]].join(";");

/** Small live illustrations for the hub's feature cards. Each one uses the SVG feature its card describes. */
export function MiniDemo({ kind }: { kind: number }) {
  const common = { viewBox: "0 0 160 100", "aria-hidden": true as const, focusable: "false" as const, "data-live": "", className: "fsf-mini" };
  switch (kind) {
    case 0:
      return <svg {...common}>
        {[34, 24, 14].map((r, index) => <circle key={r} cx="80" cy="50" r={r} fill="none" stroke={[cobalt, cyan, lime][index]} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${r * 2.2} ${r * 4.1}`}>
          <animateTransform attributeName="transform" type="rotate" from={`${index % 2 ? 360 : 0} 80 50`} to={`${index % 2 ? 0 : 360} 80 50`} dur={`${2.4 - index * 0.6}s`} repeatCount="indefinite" />
        </circle>)}
        <circle cx="80" cy="50" r="3" fill={ink} />
      </svg>;
    case 1:
      return <svg {...common}>
        <g className="mini-bars">{[0, 1, 2, 3, 4, 5, 6, 7].map((index) => <rect key={index} x={30 + index * 13} y="22" width="8" height="58" rx="1" fill={index % 3 === 0 ? lime : index % 3 === 1 ? cobalt : cyan} style={{ animationDelay: `${-index * 0.14}s` }} />)}</g>
        <path d="M24 82H136" stroke={ink} strokeOpacity="0.35" />
      </svg>;
    case 2:
      return <svg {...common}>
        <path d={miniShapes[0]} fill={cobalt} fillOpacity="0.9" stroke={cyan} strokeWidth="1.5"><animate attributeName="d" dur="6s" repeatCount="indefinite" values={morph} keyTimes="0;0.25;0.5;0.75;1" calcMode="spline" keySplines="0.65 0 0.35 1;0.65 0 0.35 1;0.65 0 0.35 1;0.65 0 0.35 1" /></path>
      </svg>;
    case 3:
      return <svg {...common}>
        <path id="mini-motion-path" d="M14 72C44 72 40 26 80 26S116 74 146 30" fill="none" stroke={ink} strokeOpacity="0.35" strokeDasharray="2 5" />
        {[0.3, 0.2, 0.1].map((offset, index) => <circle key={offset} r={1.4 + index * 0.5} fill={lime} fillOpacity={0.25 + index * 0.2}><animateMotion dur="3s" begin={`-${offset}s`} repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"><mpath href="#mini-motion-path" /></animateMotion></circle>)}
        <path d="M8 0L-5-5L-2 0L-5 5Z" fill={lime}><animateMotion dur="3s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"><mpath href="#mini-motion-path" /></animateMotion></path>
      </svg>;
    case 4:
      return <svg {...common}>
        <defs>
          <filter id="mini-wobble" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="noise"><animate attributeName="baseFrequency" values="0.03;0.055;0.03" dur="6s" repeatCount="indefinite" /></feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" result="warp" />
            <feGaussianBlur in="warp" stdDeviation="2.5" result="glow" />
            <feMerge><feMergeNode in="glow" /><feMergeNode in="warp" /></feMerge>
          </filter>
        </defs>
        <g filter="url(#mini-wobble)"><circle cx="80" cy="50" r="28" fill="none" stroke={lime} strokeWidth="5" /><circle cx="80" cy="50" r="12" fill={cyan} /></g>
      </svg>;
    case 5:
      return <svg {...common}>
        <defs>
          <pattern id="mini-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="4" height="8" fill={cobalt} /></pattern>
          <radialGradient id="mini-spot"><stop offset="0" stopColor="#fff" /><stop offset="0.65" stopColor="#fff" stopOpacity="0.85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <mask id="mini-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="160" height="100"><circle cx="80" cy="50" r="30" fill="url(#mini-spot)"><animate attributeName="cx" values="44;116;44" dur="4s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" /></circle></mask>
          <clipPath id="mini-clip"><rect x="16" y="14" width="128" height="72" rx="10" /></clipPath>
        </defs>
        <rect x="16" y="14" width="128" height="72" rx="10" fill="none" stroke={ink} strokeOpacity="0.3" />
        <g clipPath="url(#mini-clip)"><rect width="160" height="100" fill="url(#mini-stripes)" mask="url(#mini-mask)" /></g>
      </svg>;
    case 6:
      return <svg {...common}>
        <path id="mini-text-path" d="M-220 64C-180 64-170 30-140 30S-100 70-70 70S-30 30 0 30S40 70 70 70S110 30 140 30S180 70 210 70" fill="none" stroke={ink} strokeOpacity="0.2" />
        <text className="mini-text"><textPath href="#mini-text-path" startOffset="192">{"text on a path · bidi · tspan · ".repeat(3)}<animate attributeName="startOffset" from="192" to="0" dur="6s" repeatCount="indefinite" /></textPath></text>
      </svg>;
    default:
      return <svg {...common}>
        <text className="mini-code" x="10" y="30">{"requestAnimationFrame"}</text>
        <text className="mini-code" x="10" y="46" fillOpacity="0.6">{"setAttribute('cy')"}</text>
        <path d="M114 84H158" stroke={ink} strokeOpacity="0.35" />
        <ellipse cx="136" cy="84" rx="10" ry="2.5" fill={ink} fillOpacity="0.25"><animate attributeName="rx" values="12;6;12" dur="1.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0 0 0.58 1;0.42 0 1 1" /></ellipse>
        <ellipse cx="136" cy="74" rx="10" ry="10" fill={lime}>
          <animate attributeName="cy" values="74;30;74" dur="1.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0 0 0.58 1;0.42 0 1 1" />
          <animate attributeName="ry" values="7.5;10;10;10;7.5" keyTimes="0;0.12;0.5;0.88;1" dur="1.2s" repeatCount="indefinite" />
          <animate attributeName="rx" values="12;10;10;10;12" keyTimes="0;0.12;0.5;0.88;1" dur="1.2s" repeatCount="indefinite" />
        </ellipse>
      </svg>;
  }
}
