import { getCopy, type Locale } from "@/content";
import { formatPostDate } from "@/content/blog";
import { plainText } from "@/content/blog/markdown.mjs";
import { fill, fsfLinks, fsfSnapshot, getFsfCopy, getGuides, guideGroups, guidePath, type Guide } from "@/content/fsf";
import { Blocks } from "../markdown";
import { ExternalLink, FinalCta } from "../site-shell";
import { GuideFigure } from "./figures";
import { LiveSvg } from "./live-svg";

function GuideNav({ locale, current, label }: { locale: Locale; current: Guide; label: string }) {
  const fsf = getFsfCopy(locale);
  const guides = getGuides(locale);
  return <nav className="fsf-guide-nav" aria-label={label}>
    {guideGroups.map((group) => <div key={group}>
      <h2>{fsf.guides.groups[group]}</h2>
      <ol>{guides.filter((guide) => guide.group === group).map((guide) => <li key={guide.slug}><a href={guidePath(locale, guide.slug)} aria-current={guide.slug === current.slug ? "page" : undefined}>{guide.nav}</a></li>)}</ol>
    </div>)}
  </nav>;
}

export function FsfGuidePage({ guide, locale }: { guide: Guide; locale: Locale }) {
  const fsf = getFsfCopy(locale);
  const external = getCopy(locale).common.external;
  const guides = getGuides(locale);
  const index = guides.findIndex((item) => item.slug === guide.slug);
  const previous = guides[index - 1];
  const next = guides[index + 1];
  const headings = guide.blocks.filter((block) => block.type === "heading" && block.level === 2);
  return <>
    <LiveSvg />
    <article className="fsf-guide">
      <header className="fsf-guide-header">
        <p className="section-label"><a href={guidePath(locale)}>{fsf.navLabel}</a> · {fsf.guide.kicker[guide.group]}</p>
        <h1>{guide.title}</h1>
        <p className="fsf-guide-lede">{guide.description}</p>
        <p className="fsf-guide-facts">
          <time dateTime={guide.updated ?? guide.published}>{fill(fsf.guide.updated, { date: formatPostDate(guide.updated ?? guide.published, locale) })}</time>
          <span>{fill(fsf.guide.minutes, { minutes: guide.minutes })}</span>
          <span>{fill(fsf.guide.version, { version: fsfSnapshot.version })}</span>
        </p>
      </header>
      <div className="fsf-guide-layout">
        <aside className="fsf-guide-aside">
          <GuideNav locale={locale} current={guide} label={fsf.guide.allGuides} />
          {headings.length > 1 ? <nav className="fsf-toc" aria-label={fsf.guide.onThisPage}>
            <h2 className="section-label">{fsf.guide.onThisPage}</h2>
            <ol>{headings.map((heading) => heading.type === "heading" ? <li key={heading.id}><a href={`#${heading.id}`}>{plainText(heading.children)}</a></li> : null)}</ol>
          </nav> : null}
        </aside>
        <div>
          <details className="fsf-guide-menu">
            <summary>{fsf.guide.allGuides}</summary>
            <GuideNav locale={locale} current={guide} label={fsf.guide.allGuides} />
          </details>
          <div className="prose fsf-prose"><Blocks blocks={guide.blocks} locale={locale} external={external} figure={(name, captionId) => <GuideFigure name={name} captionId={captionId} locale={locale} />} /></div>
        </div>
      </div>
      <nav className="fsf-pager" aria-label={fsf.guide.allGuides}>
        {previous ? <a href={guidePath(locale, previous.slug)} rel="prev"><small><span aria-hidden="true">←</span> {fsf.guide.previous}</small><strong>{previous.nav}</strong></a> : <a href={guidePath(locale)}><small><span aria-hidden="true">←</span> {fsf.guide.overview}</small><strong>{fsf.navLabel}</strong></a>}
        {next ? <a href={guidePath(locale, next.slug)} rel="next"><small>{fsf.guide.next} <span aria-hidden="true">→</span></small><strong>{next.nav}</strong></a> : <a href={guidePath(locale)}><small>{fsf.guide.overview} <span aria-hidden="true">→</span></small><strong>{fsf.navLabel}</strong></a>}
      </nav>
      <p className="fsf-issue"><ExternalLink label={external} href={fsfLinks.issues}>{fsf.guide.issue}<span aria-hidden="true"> ↗</span></ExternalLink></p>
    </article>
    <FinalCta locale={locale} />
  </>;
}

