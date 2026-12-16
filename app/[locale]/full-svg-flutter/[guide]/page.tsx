import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FsfGuidePage } from "@/components/fsf/guide-page";
import { fsfShareImage } from "@/components/fsf/share-image";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { getCopy, isLocale } from "@/content";
import { documentText } from "@/content/blog/markdown.mjs";
import { fsfSection, getFsfCopy, getGuide, guideParams, guidePath, isGuideSlug } from "@/content/fsf";
import { absoluteUrl } from "@/content/shared";
import { breadcrumbSchema, jsonLd, pageMetadata, personId, websiteId } from "@/app/seo";
import { fsfSoftwareId, fsfSoftwareSchema } from "@/app/fsf-schema";

export function generateStaticParams() { return guideParams(); }

export async function generateMetadata({ params }: { params: Promise<{ locale: string; guide: string }> }): Promise<Metadata> {
  const { locale, guide: slug } = await params;
  if (!isLocale(locale) || !isGuideSlug(slug)) return {};
  const guide = getGuide(locale, slug);
  if (!guide) return {};
  return pageMetadata(locale, `${fsfSection}/${slug}`, guide, "article", { publishedTime: guide.published, modifiedTime: guide.updated, image: fsfShareImage });
}

export default async function LocalizedFsfGuide({ params }: { params: Promise<{ locale: string; guide: string }> }) {
  const { locale, guide: slug } = await params;
  if (!isLocale(locale) || !isGuideSlug(slug)) notFound();
  const guide = getGuide(locale, slug);
  if (!guide) notFound();
  const copy = getCopy(locale);
  const fsf = getFsfCopy(locale);
  const url = absoluteUrl(guidePath(locale, slug));
  const article = {
    "@type": "TechArticle",
    "@id": url,
    url,
    mainEntityOfPage: url,
    headline: guide.title,
    description: guide.description,
    datePublished: guide.published,
    dateModified: guide.updated ?? guide.published,
    inLanguage: locale,
    author: { "@id": personId },
    publisher: { "@id": personId },
    image: absoluteUrl(fsfShareImage.url),
    about: { "@id": fsfSoftwareId },
    proficiencyLevel: guide.level,
    dependencies: "Flutter 3.32 or newer, full_svg_flutter",
    keywords: guide.keywords.join(", "),
    wordCount: documentText(guide.blocks).split(/\s+/).filter(Boolean).length,
    isPartOf: [{ "@id": absoluteUrl(guidePath(locale)) }, { "@id": websiteId }],
    breadcrumb: { "@id": `${url}#breadcrumb` },
    ...(locale === "en" ? {} : { translationOfWork: { "@id": absoluteUrl(guidePath("en", slug)) } }),
  };
  return <><a className="skip-link" href="#content">{copy.common.skip}</a><div className="site-shell"><SiteHeader locale={locale} page={`${fsfSection}/${slug}`} /><main id="content"><FsfGuidePage guide={guide} locale={locale} /></main><SiteFooter locale={locale} /></div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([article, fsfSoftwareSchema(locale), breadcrumbSchema(locale, `${fsfSection}/${slug}`, guide.nav, { page: fsfSection, name: fsf.navLabel })]) }} /></>;
}
