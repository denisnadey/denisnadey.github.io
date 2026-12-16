import { Fragment, type ReactNode } from "react";
import { isPage, type Locale } from "@/content";
import { blogPath } from "@/content/blog";
import type { Block, Inline } from "@/content/blog/markdown.mjs";
import { fsfSection, guidePath, isGuideSlug } from "@/content/fsf";
import { routePath } from "@/content/shared";
import { ExternalLink } from "./site-shell";

/**
 * Markdown link targets that stay inside the reader's locale:
 * `post:slug#hash` (blog), `guide:slug#hash` (full_svg_flutter guides), and `page:slug#hash` (site pages).
 */
export function resolveHref(href: string, locale: Locale): { href: string; external: boolean } {
  const [scheme, rest = ""] = href.includes(":") ? [href.slice(0, href.indexOf(":")), href.slice(href.indexOf(":") + 1)] : ["", href];
  const [target, hash] = rest.split("#");
  const anchor = hash ? `#${hash}` : "";
  if (scheme === "post") return { href: `${blogPath(locale, target)}${anchor}`, external: false };
  if (scheme === "guide") {
    if (!isGuideSlug(target)) throw new Error(`Unknown guide link "${href}"`);
    return { href: `${guidePath(locale, target)}${anchor}`, external: false };
  }
  if (scheme === "page") {
    if (target === "home" || target === "") return { href: `${routePath(locale)}${anchor}`, external: false };
    if (target === fsfSection) return { href: `${guidePath(locale)}${anchor}`, external: false };
    if (target === "docs" || target === "blog" || isPage(target)) return { href: `${routePath(locale, target)}${anchor}`, external: false };
    throw new Error(`Unknown page link "${href}"`);
  }
  if (scheme === "http" || scheme === "https") return { href, external: true };
  return { href, external: false };
}

export function Inlines({ nodes, locale, external }: { nodes: Inline[]; locale: Locale; external: string }) {
  return nodes.map((node, index) => {
    if (node.type === "text") return <Fragment key={index}>{node.value}</Fragment>;
    if (node.type === "code") return <code key={index}>{node.value}</code>;
    if (node.type === "break") return <br key={index} />;
    const children = <Inlines nodes={node.children} locale={locale} external={external} />;
    if (node.type === "strong") return <strong key={index}>{children}</strong>;
    if (node.type === "em") return <em key={index}>{children}</em>;
    const target = resolveHref(node.href, locale);
    return target.external ? <ExternalLink key={index} href={target.href} label={external}>{children}</ExternalLink> : <a key={index} href={target.href}>{children}</a>;
  });
}

/** Renders a named illustration for ```figure-<name> blocks; without one, the caption stands alone. */
export type FigureRenderer = (name: string, captionId: string) => ReactNode;

export function BlockView({ block, locale, external, figure, index = 0 }: { block: Block; locale: Locale; external: string; figure?: FigureRenderer; index?: number }) {
  const inline = (nodes: Inline[]) => <Inlines nodes={nodes} locale={locale} external={external} />;
  switch (block.type) {
    case "paragraph":
      return <p>{inline(block.children)}</p>;
    case "heading":
      return block.level === 2 ? <h2 id={block.id}>{inline(block.children)}</h2> : <h3 id={block.id}>{inline(block.children)}</h3>;
    case "list": {
      const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{inline(item)}</li>);
      return block.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "code":
      return <pre data-lang={block.lang || undefined}><code>{block.value}</code></pre>;
    case "flow":
      return <ol className="post-flow">{block.steps.map((step, stepIndex) => <li key={stepIndex}>{inline(step)}</li>)}</ol>;
    case "figure": {
      const captionId = `figure-${block.name}-${index}`;
      return <figure className="prose-figure" data-figure={block.name}>{figure?.(block.name, captionId)}<figcaption id={captionId}>{inline(block.caption)}</figcaption></figure>;
    }
    case "table":
      return <div className="prose-table">
        <table>
          <thead><tr>{block.head.map((cell, column) => <th key={column} scope="col" style={block.align[column] ? { textAlign: block.align[column] } : undefined}>{inline(cell)}</th>)}</tr></thead>
          <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, column) => column === 0 ? <th key={column} scope="row">{inline(cell)}</th> : <td key={column} style={block.align[column] ? { textAlign: block.align[column] } : undefined}>{inline(cell)}</td>)}</tr>)}</tbody>
        </table>
      </div>;
    case "quote":
      return <blockquote>{block.children.map((child, childIndex) => <BlockView key={childIndex} block={child} locale={locale} external={external} figure={figure} index={childIndex} />)}</blockquote>;
    case "rule":
      return <hr />;
  }
}

export function Blocks({ blocks, locale, external, figure }: { blocks: Block[]; locale: Locale; external: string; figure?: FigureRenderer }) {
  return blocks.map((block, index) => <BlockView key={index} block={block} locale={locale} external={external} figure={figure} index={index} />);
}
