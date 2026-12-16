import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import { checkFsf, listGuideSlugs } from "../scripts/check-fsf.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `fsf-${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };

const locales = ["en", "ru", "de", "fr", "es", "it", "pl", "pt", "lv", "ka", "ar"];
const guides = await listGuideSlugs();
const botUserAgent = "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)";
/** Guides and the illustrations their Markdown places; every one must render as inline SVG. */
const guideFigures = {
  "getting-started": ["routing"],
  animation: ["showreel"],
  "svgator-and-javascript": ["js-bridge"],
  "devtools-inspector": ["devtools"],
  "how-it-works": ["pipeline"],
  "animation-engine": ["timeline", "calc-modes", "morph"],
  "filters-masks-and-text": ["filter-graph", "filter-gallery", "mask", "text-path"],
};

async function render(path, userAgent = botUserAgent) {
  return worker.fetch(new Request(`https://denisnadey.com${path}`, { headers: { accept: "text/html", "user-agent": userAgent } }), env, ctx);
}

const headOf = (html) => html.slice(0, html.indexOf("</head>"));
const graphOf = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])["@graph"];

test("every guide and dictionary of the full_svg_flutter section is translated with the English structure", async () => {
  const { errors, slugs } = await checkFsf();
  assert.ok(slugs.length >= 9, "the section has its guides");
  assert.deepEqual(errors, [], `run \`npm run check:fsf\` for details:\n${errors.join("\n")}`);
});

test("the share image of the section exists", async () => {
  await access(new URL("../public/og-full-svg-flutter.jpg", import.meta.url));
});

test("renders the hub in every locale with the package, FAQ, and breadcrumb structured data", async () => {
  for (const locale of locales) {
    const path = `/${locale}/full-svg-flutter/`;
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const head = headOf(html);
    assert.match(head, new RegExp(`<link rel="canonical" href="https://denisnadey\\.com${path.replace(/\//g, "\\/")}"`), `${path} canonical`);
    assert.match(head, /<title>[^<]*full_svg_flutter/, `${path} title names the package`);
    assert.match(head, /<meta property="og:image" content="https:\/\/denisnadey\.com\/og-full-svg-flutter\.jpg"/, `${path} share image`);
    const graph = graphOf(html);
    const types = graph.map((node) => node["@type"]);
    for (const type of ["CollectionPage", "SoftwareSourceCode", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(type), `${path} has ${type}`);
    const software = graph.find((node) => node["@type"] === "SoftwareSourceCode");
    assert.equal(software["@id"], "https://pub.dev/packages/full_svg_flutter");
    assert.match(software.version, /^\d+\.\d+\.\d+$/);
    assert.equal(graph.find((node) => node["@type"] === "FAQPage").mainEntity.length, 12, `${path} FAQ`);
    assert.match(html, /id="fsf-showreel"[^>]*data-live/, `${path} live showreel`);
    assert.match(html, /aria-current="page"[^>]*>full_svg_flutter</, `${path} marks the section in the header`);
    for (const slug of guides) assert.match(html, new RegExp(`href="/${locale}/full-svg-flutter/${slug}/"`), `${path} links to ${slug}`);
  }
});

test("renders every guide in every locale as a TechArticle with figures, code, and a translation link", async () => {
  for (const locale of locales) {
    for (const slug of guides) {
      const path = `/${locale}/full-svg-flutter/${slug}/`;
      const response = await render(path);
      assert.equal(response.status, 200, path);
      const html = await response.text();
      assert.equal((html.match(/<h1\b/gi) ?? []).length, 1, `${path} has one H1`);
      assert.match(headOf(html), /<meta property="og:type" content="article"/, `${path} og:type`);
      const graph = graphOf(html);
      const article = graph.find((node) => node["@type"] === "TechArticle");
      assert.ok(article, `${path} TechArticle`);
      assert.equal(article.about["@id"], "https://pub.dev/packages/full_svg_flutter");
      assert.equal(graph.find((node) => node["@type"] === "BreadcrumbList").itemListElement.length, 3, `${path} breadcrumb is Home → section → guide`);
      if (locale === "en") assert.equal(article.translationOfWork, undefined);
      else assert.equal(article.translationOfWork["@id"], `https://denisnadey.com/en/full-svg-flutter/${slug}/`);
      for (const figure of guideFigures[slug] ?? []) assert.match(html, new RegExp(`data-figure="${figure}"[^>]*>\\s*(?:<div[^>]*>\\s*)?<svg`), `${path} renders figure ${figure}`);
      assert.match(html, /aria-current="true"[^>]*>full_svg_flutter</, `${path} keeps the section current in the header`);
    }
  }
  const russian = await (await render("/ru/full-svg-flutter/getting-started/")).text();
  assert.match(russian, /FSvgPicture\.asset\(/, "code blocks survive translation");
  const missing = await render("/en/full-svg-flutter/does-not-exist/");
  assert.equal(missing.status, 404);
});

test("links the section from the home, open source, and docs pages and lists it in the sitemap", async () => {
  for (const path of ["/en/", "/en/open-source/", "/en/docs/", "/en/blog/full-svg-flutter-1-6/"]) {
    const html = await (await render(path)).text();
    assert.match(html, /href="\/en\/full-svg-flutter\/"/, `${path} links to the hub`);
  }
  const sitemap = await (await render("/sitemap.xml")).text();
  for (const locale of locales) {
    assert.match(sitemap, new RegExp(`<loc>https://denisnadey\\.com/${locale}/full-svg-flutter/</loc>`), `sitemap lists the ${locale} hub`);
    for (const slug of guides) assert.match(sitemap, new RegExp(`<loc>https://denisnadey\\.com/${locale}/full-svg-flutter/${slug}/</loc>`), `sitemap lists ${locale}/${slug}`);
  }
});
