import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkBlog } from "../scripts/check-blog.mjs";

const docsSource = await readFile(new URL("../content/docs.ts", import.meta.url), "utf8");
const typedLocaleSources = await Promise.all(["lv", "ka", "ar"].map((locale) => readFile(new URL(`../content/${locale}.ts`, import.meta.url), "utf8")));

const locales = ["es", "it", "pl", "pt"];

test("locale dictionaries contain every public content group", async () => {
  for (const locale of locales) {
    const data = JSON.parse(await readFile(new URL(`../content/${locale}.json`, import.meta.url), "utf8"));
    for (const key of ["seo", "nav", "common", "home", "work", "openSource", "services", "experience", "about", "contact"]) {
      assert.ok(data[key], `${locale} missing ${key}`);
    }
    assert.equal(data.work.cases.length, 4);
    assert.equal(data.services.items.length, 6);
    assert.equal(data.experience.roles.length, 6);
    assert.ok(data.seo.home.title && data.seo.contact.description);
  }
});

test("documentation contains every required locale and package", () => {
  for (const locale of ["en", "ru", "de", "fr", "es", "it", "pl", "pt", "lv", "ka", "ar"]) {
    assert.match(docsSource, new RegExp(`\\n  ${locale}: \\{`), `${locale} docs missing`);
  }
  for (const packageName of ["full_svg_flutter", "woff2", "quickjs_engine"]) {
    assert.match(docsSource, new RegExp(packageName), `${packageName} docs missing`);
  }
});

test("every blog post is translated into every locale with the English structure", async () => {
  const { errors, slugs } = await checkBlog();
  assert.ok(slugs.length > 0, "the blog has posts");
  assert.deepEqual(errors, [], `run \`node scripts/check-blog.mjs\` for details:\n${errors.join("\n")}`);
});

test("Latvian, Georgian, and Arabic dictionaries contain every public content group", () => {
  for (const [index, locale] of ["lv", "ka", "ar"].entries()) {
    for (const key of ["seo", "nav", "common", "home", "work", "openSource", "services", "experience", "about", "contact"]) {
      assert.match(typedLocaleSources[index], new RegExp(`\\n  ${key}:`), `${locale} missing ${key}`);
    }
  }
});
