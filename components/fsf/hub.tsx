import { getCopy, type Locale } from "@/content";
import { formatPostDate } from "@/content/blog";
import { getDocsCopy } from "@/content/docs";
import { fill, formatNumber, fsfLinks, fsfReleases, fsfSnapshot, getFsfCopy, getGuides, guideGroups, guidePath, type GuideSlug } from "@/content/fsf";
import { routePath } from "@/content/shared";
import { ExternalLink, FinalCta } from "../site-shell";
import { CopyCommand } from "./copy-command";
import { MiniDemo, PipelineFigure } from "./figures";
import { LiveSvg } from "./live-svg";
import { Showreel } from "./showreel";
import { ShowreelControls } from "./showreel-controls";

/** Each feature card links to the guide section that explains it; anchors are pinned in every locale. */
const featureLinks: Array<{ guide: GuideSlug; anchor?: string }> = [
  { guide: "animation-engine", anchor: "smil-timing" },
  { guide: "animation", anchor: "css-animation" },
  { guide: "animation-engine", anchor: "path-morphing" },
  { guide: "animation-engine", anchor: "motion-paths" },
  { guide: "filters-masks-and-text", anchor: "filters" },
  { guide: "filters-masks-and-text", anchor: "masks-and-clipping" },
  { guide: "filters-masks-and-text", anchor: "text" },
  { guide: "svgator-and-javascript" },
];

const quickStartCode = [
  "flutter pub add full_svg_flutter",
  `import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/hero.svg',
  width: 240,
  semanticsLabel: 'Product illustration',
)`,
  `final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);`,
];

const compareGlyph: Record<string, string> = { yes: "●", native: "●", no: "—", partial: "◐", varies: "◐", convert: "↻", na: "·" };

export function FsfHubPage({ locale }: { locale: Locale }) {
  const copy = getCopy(locale);
  const fsf = getFsfCopy(locale);
  const docs = getDocsCopy(locale);
  const guides = getGuides(locale);
  const external = copy.common.external;
  const stats = [
    { value: fsfSnapshot.version, label: fsf.stats.version },
    { value: `${fsfSnapshot.pubPoints}`, label: fill(fsf.stats.points, { max: fsfSnapshot.maxPubPoints }) },
    { value: formatNumber(fsfSnapshot.downloads30Days, locale), label: fsf.stats.downloads },
    { value: `${fsfSnapshot.releases}`, label: fill(fsf.stats.releases, { date: formatPostDate(fsfSnapshot.firstRelease, locale) }) },
    { value: `${fsfSnapshot.platforms}`, label: fsf.stats.platforms },
  ];
  const related = docs.packages.filter((pkg) => pkg.slug !== "full-svg-flutter");

  return <>
    <LiveSvg />
    <section className="fsf-hero">
      <div className="fsf-hero-copy">
        <p className="fsf-hero-label"><span>{fsf.hero.label}</span></p>
        <h1>{fsf.hero.titleLead}<em>{fsf.hero.titleEmphasis}</em></h1>
        <p className="fsf-lede">{fsf.hero.intro}</p>
        <p className="fsf-byline"><a href={routePath(locale, "about")}>{fsf.hero.byline}<span aria-hidden="true"> →</span></a></p>
        <div className="fsf-actions">
          <a className="button primary" href={guidePath(locale, "getting-started")}>{fsf.hero.start}<span aria-hidden="true">→</span></a>
          <ExternalLink label={external} className="button line" href={fsfLinks.pub}>{fsf.hero.pub}<span aria-hidden="true">↗</span></ExternalLink>
          <ExternalLink label={external} className="button line" href={fsfLinks.repository}>{fsf.hero.github}<span aria-hidden="true">↗</span></ExternalLink>
        </div>
        <CopyCommand label={fsf.hero.installLabel} command="flutter pub add full_svg_flutter" copy={fsf.hero.copy} copied={fsf.hero.copied} />
      </div>
      <figure className="fsf-stage" aria-labelledby="fsf-stage-caption">
        <p className="fsf-stage-label">{fsf.demo.label}</p>
        <Showreel id="fsf-showreel" />
        <ShowreelControls target="fsf-showreel" labels={fsf.demo} />
        <figcaption id="fsf-stage-caption">{fsf.demo.caption}</figcaption>
      </figure>
    </section>

    <section className="proof-section fsf-stats">
      <p className="section-label">{fill(fsf.stats.label, { date: formatPostDate(fsfSnapshot.date, locale) })}</p>
      <div className="proof-grid">{stats.map((item) => <article key={item.label}><strong>{item.value}</strong><span>{item.label}</span></article>)}</div>
    </section>

    <section className="fsf-features" id="features">
      <div className="section-heading"><p className="section-label">{fsf.features.label}</p><h2>{fsf.features.title}</h2><p>{fsf.features.intro}</p></div>
      <div className="fsf-feature-grid">
        {fsf.features.items.map((item, index) => {
          const link = featureLinks[index];
          return <a className="fsf-feature" key={item.code} href={`${guidePath(locale, link.guide)}${link.anchor ? `#${link.anchor}` : ""}`}>
            <span className="fsf-feature-art"><MiniDemo kind={index} /></span>
            <code>{item.code}</code>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
            <b>{fsf.features.more}<span aria-hidden="true"> →</span></b>
          </a>;
        })}
      </div>
    </section>

    <section className="fsf-pipeline">
      <div className="fsf-pipeline-copy">
        <p className="section-label">{fsf.pipeline.label}</p>
        <h2>{fsf.pipeline.title}</h2>
        <p id="fsf-pipeline-body">{fsf.pipeline.body}</p>
        <a className="button line" href={guidePath(locale, "how-it-works")}>{fsf.pipeline.link}<span aria-hidden="true">→</span></a>
      </div>
      <PipelineFigure captionId="fsf-pipeline-body" labels={fsf.figures} />
    </section>

    <section className="fsf-quickstart">
      <div className="section-heading"><p className="section-label">{fsf.quickStart.label}</p><h2>{fsf.quickStart.title}</h2></div>
      <ol className="fsf-steps">
        {fsf.quickStart.steps.map((step, index) => <li key={step.title}>
          <span>0{index + 1}</span>
          <h3>{step.title}</h3>
          <p>{step.body}</p>
          <pre data-lang={index === 0 ? "bash" : "dart"}><code>{quickStartCode[index]}</code></pre>
        </li>)}
      </ol>
    </section>

    <section className="fsf-compare" id="compare">
      <div className="section-heading"><p className="section-label">{fsf.compare.label}</p><h2>{fsf.compare.title}</h2><p>{fsf.compare.intro}</p></div>
      <div className="fsf-table">
        <table>
          <caption id="fsf-compare-caption" className="sr-only">{fsf.compare.title}</caption>
          <thead><tr><th scope="col">{fsf.compare.feature}</th>{fsf.compare.columns.map((column, index) => <th scope="col" key={column} className={index === 0 ? "is-ours" : undefined} lang="en">{column}</th>)}</tr></thead>
          <tbody>{fsf.compare.rows.map((row) => <tr key={row.feature}><th scope="row">{row.feature}</th>{row.values.map((value, index) => {
            const text = fsf.compare.legend[value as keyof typeof fsf.compare.legend];
            return <td key={index} className={`is-${value}${index === 0 ? " is-ours" : ""}`}><span aria-hidden="true">{compareGlyph[value]}</span> {text}</td>;
          })}</tr>)}</tbody>
        </table>
      </div>
      <p className="fsf-note">{fsf.compare.note} <a href={guidePath(locale, "vs-flutter-svg-lottie-rive")}>{fsf.compare.link}<span aria-hidden="true"> →</span></a></p>
    </section>

    <section className="fsf-guides" id="guides">
      <div className="section-heading"><p className="section-label">{fsf.guides.label}</p><h2>{fsf.guides.title}</h2><p>{fsf.guides.intro}</p></div>
      {guideGroups.map((group) => <div className="fsf-guide-group" key={group}>
        <h3 className="section-label">{fsf.guides.groups[group]}</h3>
        <ol className="work-list fsf-guide-list">{guides.filter((guide) => guide.group === group).map((guide) => <li key={guide.slug}><a href={guidePath(locale, guide.slug)}>
          <span>{fill(fsf.guides.minutes, { minutes: guide.minutes })}</span>
          <h3>{guide.title}</h3>
          <p>{guide.description}</p>
          <b aria-hidden="true">→</b>
        </a></li>)}</ol>
      </div>)}
    </section>

    <section className="fsf-releases">
      <div className="section-heading"><p className="section-label">{fsf.releases.label}</p><h2>{fsf.releases.title}</h2></div>
      <ol className="fsf-release-list">
        {fsfReleases.map((release) => <li key={release.version}>
          <code>{release.version}</code>
          <time dateTime={release.date}>{formatPostDate(release.date, locale)}</time>
          <p>{fsf.releases.items[release.version]}</p>
        </li>)}
      </ol>
      <ExternalLink label={external} className="text-link" href={fsfLinks.changelog}>{fsf.releases.changelog}<span aria-hidden="true">↗</span></ExternalLink>
    </section>

    <section className="fsf-faq" id="faq">
      <div className="section-heading"><p className="section-label">{fsf.faq.label}</p><h2>{fsf.faq.title}</h2></div>
      <div className="fsf-faq-list">
        {fsf.faq.items.map((item, index) => <details key={item.q} open={index < 2}>
          <summary><h3>{item.q}</h3></summary>
          <p>{item.a}</p>
        </details>)}
      </div>
    </section>

    <section className="fsf-author">
      <div><p className="section-label">{fsf.author.label}</p><h2>{fsf.author.title}</h2></div>
      <div>
        <p>{fsf.author.body}</p>
        <div className="inline-actions">
          <a className="button primary" href={routePath(locale, "contact")}>{fsf.author.contact}<span aria-hidden="true">↗</span></a>
          <a className="button line" href={routePath(locale, "about")}>{fsf.author.about}<span aria-hidden="true">→</span></a>
          <ExternalLink label={external} className="button line" href={fsfLinks.publisher}>{fsf.author.publisher}<span aria-hidden="true">↗</span></ExternalLink>
        </div>
      </div>
    </section>

    <section className="package-ecosystem fsf-related">
      <div className="section-heading"><p className="section-label">{fsf.related.label}</p><h2>{fsf.related.title}</h2></div>
      <div>{related.map((pkg) => <a href={`${routePath(locale, "docs")}#${pkg.slug}`} key={pkg.slug}><span>v{pkg.version}</span><h3>{pkg.name}</h3><p>{pkg.tagline}</p><b aria-hidden="true">→</b></a>)}</div>
    </section>
    <FinalCta locale={locale} />
  </>;
}
