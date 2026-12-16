import { getCopy, type Locale } from "@/content";
import { blogPath, blogSourceLocale, formatPostDate, getBlogCopy, getPosts, readingTime, type BlogPost } from "@/content/blog";
import { Blocks } from "./markdown";
import { ExternalLink, FinalCta, PageIntro } from "./site-shell";

function PostMeta({ post, locale }: { post: BlogPost; locale: Locale }) {
  const copy = getBlogCopy(locale);
  return <><time dateTime={post.published}>{formatPostDate(post.published, locale)}</time><span>{copy.kinds[post.kind]}</span><span>{readingTime(copy, post.minutes)}</span></>;
}

export function BlogIndexPage({ locale }: { locale: Locale }) {
  const copy = getBlogCopy(locale);
  return <>
    <PageIntro className="blog-intro" label={copy.navLabel} title={copy.title} intro={copy.intro} />
    <ol className="post-list">
      {getPosts(locale).map((post) => <li key={post.slug}>
        <a href={blogPath(locale, post.slug)}>
          <p className="post-list-meta"><PostMeta post={post} locale={locale} />{post.linkedin ? <span>LinkedIn</span> : null}</p>
          <h2>{post.title}</h2>
          <p>{post.description}</p>
          <b aria-hidden="true">→</b>
        </a>
      </li>)}
    </ol>
    <FinalCta locale={locale} />
  </>;
}

export function BlogPostPage({ post, locale }: { post: BlogPost; locale: Locale }) {
  const copy = getBlogCopy(locale);
  const external = getCopy(locale).common.external;
  return <>
    <article className="post">
      <header className="post-header">
        <p className="section-label"><a href={blogPath(locale)}>{copy.navLabel}</a> · {copy.kinds[post.kind]}</p>
        <h1>{post.title}</h1>
      </header>
      <div className="post-layout">
        <aside className="post-aside">
          <p className="post-facts"><PostMeta post={post} locale={locale} /></p>
          {post.linkedin ? <ExternalLink className="post-origin" href={post.linkedin} label={external}>{copy.originallyPublished}<span aria-hidden="true"> ↗</span></ExternalLink> : null}
          {locale !== blogSourceLocale ? <a className="post-origin" href={blogPath(blogSourceLocale, post.slug)} hrefLang={blogSourceLocale}>{copy.translatedFrom}<span aria-hidden="true"> →</span></a> : null}
          {post.tags.length ? <div className="post-tags"><p className="section-label">{copy.tagsLabel}</p><ul>{post.tags.map((tag) => <li key={tag} lang="en">{tag}</li>)}</ul></div> : null}
        </aside>
        <div className="prose"><Blocks blocks={post.blocks} locale={locale} external={external} /></div>
      </div>
      <footer className="post-footer">
        <a className="button line" href={blogPath(locale)}>{copy.allPosts}<span aria-hidden="true">→</span></a>
        {post.linkedin ? <ExternalLink className="button line" href={post.linkedin} label={external}>{copy.readOriginal}<span aria-hidden="true">↗</span></ExternalLink> : null}
      </footer>
    </article>
    <FinalCta locale={locale} />
  </>;
}

/** Home page teaser: the latest long-form articles. */
export function LatestWriting({ locale }: { locale: Locale }) {
  const copy = getBlogCopy(locale);
  const articles = getPosts(locale).filter((post) => post.kind === "article").slice(0, 3);
  if (!articles.length) return null;
  return <section className="home-work home-writing">
    <div className="section-heading"><p className="section-label">{copy.latestLabel}</p><h2>{copy.latestTitle}</h2><p>{copy.latestIntro}</p></div>
    <div className="work-list">{articles.map((post) => <a href={blogPath(locale, post.slug)} key={post.slug}><span><time dateTime={post.published}>{formatPostDate(post.published, locale)}</time></span><h3>{post.title}</h3><p>{post.description}</p><b aria-hidden="true">→</b></a>)}</div>
    <a className="text-link" href={blogPath(locale)}>{copy.viewAll}<span aria-hidden="true">→</span></a>
  </section>;
}
