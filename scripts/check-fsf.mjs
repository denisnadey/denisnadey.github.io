// Checks the full_svg_flutter section: every guide exists in every locale with the English block
// structure (same code, links, inline code, figures, tables, and pinned anchors), search snippets fit,
// and every UI dictionary has the English keys with the same {placeholders}.
//
//   node scripts/check-fsf.mjs            # every locale
//   node scripts/check-fsf.mjs ru de      # selected locales
import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parseBlocks, parseFrontmatter } from "../content/blog/markdown.mjs";
import { blogLocales, compareBlocks, keysOf } from "./check-blog.mjs";

const root = new URL("../content/fsf/", import.meta.url);
const maxDescription = 160;
const maxTitle = 70;

export async function listGuideSlugs() {
  const entries = await readdir(new URL("guides/", root), { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

async function readGuide(slug, locale) {
  try {
    const source = await readFile(new URL(`guides/${slug}/${locale}.md`, root), "utf8");
    const { data, body } = parseFrontmatter(source);
    return { data, blocks: parseBlocks(body) };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function valueAt(object, path) {
  return path.split(".").reduce((value, key) => (value == null ? undefined : value[key]), object);
}

const placeholders = (value) => [...String(value ?? "").matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(",");

export async function checkFsf(locales = blogLocales) {
  const errors = [];
  const warnings = [];
  const slugs = await listGuideSlugs();
  if (!slugs.length) errors.push("no guides found in content/fsf/guides/");
  const registry = await readFile(new URL("index.ts", root), "utf8");
  const listed = registry.slice(registry.indexOf("guideSlugs = ["), registry.indexOf("] as const"));
  const registered = [...listed.matchAll(/"([a-z0-9-]+)"/g)].map((match) => match[1]);
  for (const slug of slugs) if (!registered.includes(slug)) errors.push(`${slug}: folder exists but the guide is not listed in content/fsf/index.ts`);
  for (const slug of registered) if (!slugs.includes(slug)) errors.push(`${slug}: listed in content/fsf/index.ts but content/fsf/guides/${slug}/ is missing`);

  for (const slug of slugs) {
    const english = await readGuide(slug, "en");
    if (!english) {
      errors.push(`${slug}: missing en.md`);
      continue;
    }
    for (const locale of locales) {
      const where = `guides/${slug}/${locale}.md`;
      const guide = locale === "en" ? english : await readGuide(slug, locale);
      if (!guide) {
        errors.push(`${where}: missing`);
        continue;
      }
      const { title, description, nav } = guide.data;
      if (!title) errors.push(`${where}: front matter needs a title`);
      else if ([...title].length > maxTitle) warnings.push(`${where}: title is ${[...title].length} characters; search results show about ${maxTitle}`);
      if (!nav) errors.push(`${where}: front matter needs a nav label`);
      if (!description) errors.push(`${where}: front matter needs a description`);
      else if ([...description].length > maxDescription) errors.push(`${where}: description is ${[...description].length} characters; keep it at ${maxDescription} or fewer`);
      if (!guide.blocks.length) errors.push(`${where}: body is empty`);
      if (locale !== "en") {
        if (title && title === english.data.title) warnings.push(`${where}: title is identical to English`);
        compareBlocks(english.blocks, guide.blocks, where, errors, warnings);
      }
    }
  }

  const englishUi = JSON.parse(await readFile(new URL("ui/en.json", root), "utf8"));
  const expectedKeys = keysOf(englishUi).sort();
  for (const locale of locales) {
    const where = `ui/${locale}.json`;
    let ui;
    try {
      ui = JSON.parse(await readFile(new URL(where, root), "utf8"));
    } catch (error) {
      errors.push(`${where}: ${error.code === "ENOENT" ? "missing" : error.message}`);
      continue;
    }
    const keys = keysOf(ui).sort();
    const missing = expectedKeys.filter((key) => !keys.includes(key));
    const extra = keys.filter((key) => !expectedKeys.includes(key));
    if (missing.length) errors.push(`${where}: missing ${missing.join(", ")}`);
    if (extra.length) errors.push(`${where}: unexpected ${extra.join(", ")}`);
    for (const key of expectedKeys) {
      const value = valueAt(ui, key);
      if (value === undefined) continue;
      if (placeholders(valueAt(englishUi, key)) !== placeholders(value)) errors.push(`${where}: ${key} must keep the placeholders of English (${placeholders(valueAt(englishUi, key)) || "none"})`);
      if (locale !== "en" && typeof value === "string" && value.length > 60 && value === valueAt(englishUi, key)) warnings.push(`${where}: ${key} is identical to English (untranslated?)`);
    }
    if ([...String(ui.seo?.description ?? "")].length > maxDescription) errors.push(`${where}: seo.description is longer than ${maxDescription} characters`);
    for (const [index, row] of (ui.compare?.rows ?? []).entries()) {
      if (JSON.stringify(row.values) !== JSON.stringify(englishUi.compare.rows[index]?.values)) errors.push(`${where}: compare.rows.${index}.values must stay the same codes as English`);
    }
    if (JSON.stringify(ui.compare?.columns) !== JSON.stringify(englishUi.compare.columns)) errors.push(`${where}: compare.columns are product names and stay in English`);
    if (ui.navLabel !== englishUi.navLabel) errors.push(`${where}: navLabel is the package name and stays "${englishUi.navLabel}"`);
  }
  return { errors, warnings, slugs };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const requested = process.argv.slice(2);
  const unknown = requested.filter((locale) => !blogLocales.includes(locale));
  if (unknown.length) {
    console.error(`Unknown locale: ${unknown.join(", ")}`);
    process.exit(2);
  }
  const { errors, warnings, slugs } = await checkFsf(requested.length ? requested : blogLocales);
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  for (const error of errors) console.error(`error: ${error}`);
  console.log(`${slugs.length} guides · ${errors.length} errors · ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
