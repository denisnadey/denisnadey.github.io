/// <reference types="vite/types/importMeta.d.ts" />
import { routePath } from "../shared";
import { locales, type Locale } from "../types";
import { parseBlocks, parseFrontmatter, readingMinutes, type Block } from "../blog/markdown.mjs";
import enUi from "./ui/en.json";

/** The full_svg_flutter section: a hub page plus guides, every one of them in every locale. */
export const fsfSection = "full-svg-flutter";
export type FsfCopy = typeof enUi;

export type GuideGroup = "docs" | "internals" | "compare";
export const guideGroups: GuideGroup[] = ["docs", "internals", "compare"];

export const guideSlugs = [
  "getting-started",
  "animation",
  "migrate-from-flutter-svg",
  "svgator-and-javascript",
  "devtools-inspector",
  "how-it-works",
  "animation-engine",
  "filters-masks-and-text",
  "vs-flutter-svg-lottie-rive",
] as const;
export type GuideSlug = (typeof guideSlugs)[number];

type GuideMeta = {
  slug: GuideSlug;
  group: GuideGroup;
  /** ISO 8601 date. */
  published: string;
  updated?: string;
  /** schema.org TechArticle proficiencyLevel. */
  level: "Beginner" | "Expert";
  /** Search topics shared by every locale. */
  keywords: string[];
};

const guideMeta: GuideMeta[] = [
  { slug: "getting-started", group: "docs", published: "2026-12-16", level: "Beginner", keywords: ["full_svg_flutter", "Flutter SVG", "FSvgPicture", "SvgPicture", "SVG assets"] },
  { slug: "animation", group: "docs", published: "2026-12-16", level: "Beginner", keywords: ["animated SVG Flutter", "Flutter SVG animation", "AnimatedSvgController", "SMIL", "CSS keyframes"] },
  { slug: "migrate-from-flutter-svg", group: "docs", published: "2026-12-16", level: "Beginner", keywords: ["flutter_svg", "flutter_svg migration", "flutter_svg alternative", "SvgPicture"] },
  { slug: "svgator-and-javascript", group: "docs", published: "2026-12-16", level: "Beginner", keywords: ["SVGator Flutter", "SVG JavaScript", "QuickJS", "quickjs_engine"] },
  { slug: "devtools-inspector", group: "docs", published: "2026-12-16", level: "Beginner", keywords: ["Flutter DevTools extension", "SVG inspector", "FullSVG"] },
  { slug: "how-it-works", group: "internals", published: "2026-12-16", level: "Expert", keywords: ["SVG renderer architecture", "SVG DOM", "CSS cascade", "Flutter Canvas"] },
  { slug: "animation-engine", group: "internals", published: "2026-12-16", level: "Expert", keywords: ["SMIL timing", "path morphing", "keySplines", "calcMode", "animateMotion"] },
  { slug: "filters-masks-and-text", group: "internals", published: "2026-12-16", level: "Expert", keywords: ["SVG filters Flutter", "feGaussianBlur", "SVG mask", "textPath"] },
  { slug: "vs-flutter-svg-lottie-rive", group: "compare", published: "2026-12-16", level: "Beginner", keywords: ["flutter_svg vs Lottie", "Lottie alternative", "Rive alternative", "animated SVG without WebView"] },
];

export type Guide = GuideMeta & {
  locale: Locale;
  title: string;
  description: string;
  /** Short label for navigation. */
  nav: string;
  blocks: Block[];
  minutes: number;
};

const sources = import.meta.glob("./guides/*/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const uiSources = import.meta.glob("./ui/*.json", { import: "default", eager: true }) as Record<string, FsfCopy>;
const parsed = new Map<string, Guide | undefined>();

export function isGuideSlug(value: string): value is GuideSlug {
  return (guideSlugs as readonly string[]).includes(value);
}

export function getGuide(locale: Locale, slug: GuideSlug): Guide | undefined {
  const key = `./guides/${slug}/${locale}.md`;
  if (parsed.has(key)) return parsed.get(key);
  const source = sources[key];
  const meta = guideMeta.find((item) => item.slug === slug);
  let guide: Guide | undefined;
  if (source !== undefined && meta) {
    const { data, body } = parseFrontmatter(source);
    const blocks = parseBlocks(body);
    guide = { ...meta, locale, title: data.title ?? slug, description: data.description ?? "", nav: data.nav ?? data.title ?? slug, blocks, minutes: readingMinutes(blocks) };
  }
  parsed.set(key, guide);
  return guide;
}

/** Guides in reading order. */
export function getGuides(locale: Locale): Guide[] {
  return guideSlugs.map((slug) => getGuide(locale, slug)).filter((guide): guide is Guide => Boolean(guide));
}

export function guideParams(): Array<{ locale: Locale; guide: GuideSlug }> {
  return locales.flatMap((locale) => getGuides(locale).map((guide) => ({ locale, guide: guide.slug })));
}

export function guidePath(locale: Locale, slug?: GuideSlug): string {
  return routePath(locale, slug ? `${fsfSection}/${slug}` : fsfSection);
}

export function getFsfCopy(locale: Locale): FsfCopy {
  return uiSources[`./ui/${locale}.json`] ?? enUi;
}

/**
 * Public numbers from pub.dev, refreshed by hand. `date` is when they were read.
 * Stat labels follow the number in languages with plural agreement (ru, pl, lv: "21 релиз", "21 wydań", "21 laidiens"),
 * so recheck `stats.*` in content/fsf/ui and `openSource.proof` in the locale files when a number changes.
 */
export const fsfSnapshot = {
  date: "2026-12-16",
  version: "1.6.1",
  pubPoints: 160,
  maxPubPoints: 160,
  likes: 29,
  downloads30Days: 4190,
  releases: 21,
  firstRelease: "2026-04-26",
  platforms: 6,
  flutter: "3.32",
  license: "MIT",
} as const;

/** Release history shown on the hub; one-line summaries live in each locale's `releases.items`, keyed by version. */
export const fsfReleases = [
  { version: "1.6.1", date: "2026-12-16" },
  { version: "1.6.0", date: "2026-12-16" },
  { version: "1.5.4", date: "2026-11-05" },
  { version: "1.5.3", date: "2026-11-05" },
  { version: "1.5.2", date: "2026-09-30" },
  { version: "1.5.1", date: "2026-09-02" },
  { version: "1.5.0", date: "2026-08-24" },
  { version: "1.4.0", date: "2026-08-05" },
  { version: "1.2.0", date: "2026-05-19" },
  { version: "1.1.0", date: "2026-05-11" },
  { version: "1.0.0", date: "2026-04-26" },
] as const;

export const fsfLinks = {
  pub: "https://pub.dev/packages/full_svg_flutter",
  changelog: "https://pub.dev/packages/full_svg_flutter/changelog",
  score: "https://pub.dev/packages/full_svg_flutter/score",
  publisher: "https://pub.dev/publishers/denisnadey.com/packages",
  repository: "https://github.com/denisnadey/flutter_full_svg_support",
  issues: "https://github.com/denisnadey/flutter_full_svg_support/issues",
} as const;

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : locale).format(value);
}

/** `{name}` placeholders in UI strings. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
