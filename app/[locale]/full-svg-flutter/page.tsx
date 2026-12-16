import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FsfHubPage } from "@/components/fsf/hub";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { getCopy, isLocale, locales } from "@/content";
import { contentUpdatedAt } from "@/content/build-info";
import { fsfSection, getFsfCopy, getGuides, guidePath } from "@/content/fsf";
import { absoluteUrl, brandTitle } from "@/content/shared";
import { breadcrumbSchema, jsonLd, pageMetadata, personId, websiteId } from "@/app/seo";
import { fsfShareImage } from "@/components/fsf/share-image";
import { fsfSoftwareId, fsfSoftwareSchema } from "@/app/fsf-schema";

export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, fsfSection, getFsfCopy(locale).seo, "website", { image: fsfShareImage });
}

export default async function LocalizedFsfHub({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = getCopy(locale);
  const fsf = getFsfCopy(locale);
  const url = absoluteUrl(guidePath(locale));
  const page = {
    "@type": "CollectionPage",
    "@id": url,
    url,
    name: brandTitle(fsf.seo.title),
    description: fsf.seo.description,
    inLanguage: locale,
    isPartOf: { "@id": websiteId },
    about: { "@id": fsfSoftwareId },
    mainEntity: { "@id": fsfSoftwareId },
    author: { "@id": personId },
    dateModified: contentUpdatedAt,
    breadcrumb: { "@id": `${url}#breadcrumb` },
    hasPart: getGuides(locale).map((guide) => ({ "@type": "TechArticle", "@id": absoluteUrl(guidePath(locale, guide.slug)), headline: guide.title, url: absoluteUrl(guidePath(locale, guide.slug)) })),
  };
  const faq = {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: locale,
    isPartOf: { "@id": url },
    mainEntity: fsf.faq.items.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };
  return <><a className="skip-link" href="#content">{copy.common.skip}</a><div className="site-shell"><SiteHeader locale={locale} page={fsfSection} /><main id="content"><FsfHubPage locale={locale} /></main><SiteFooter locale={locale} /></div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([page, fsfSoftwareSchema(locale), faq, breadcrumbSchema(locale, fsfSection, fsf.navLabel)]) }} /></>;
}
