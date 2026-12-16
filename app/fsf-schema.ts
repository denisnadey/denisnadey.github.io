import type { Locale } from "@/content";
import { contentUpdatedAt } from "@/content/build-info";
import { fsfLinks, fsfSnapshot, getFsfCopy, guidePath } from "@/content/fsf";
import { absoluteUrl } from "@/content/shared";
import { personId } from "./seo";

export const fsfSoftwareId = fsfLinks.pub;

/** The package itself, described once and referenced by the hub and every guide. */
export function fsfSoftwareSchema(locale: Locale) {
  const copy = getFsfCopy(locale);
  return {
    "@type": "SoftwareSourceCode",
    "@id": fsfSoftwareId,
    name: "full_svg_flutter",
    alternateName: ["full svg flutter", "FullSVG", "flutter_full_svg_support"],
    description: copy.seo.description,
    url: absoluteUrl(guidePath(locale)),
    sameAs: [fsfLinks.pub, fsfLinks.repository],
    codeRepository: fsfLinks.repository,
    downloadUrl: fsfLinks.pub,
    version: fsfSnapshot.version,
    programmingLanguage: { "@type": "ComputerLanguage", name: "Dart" },
    runtimePlatform: "Flutter",
    targetProduct: { "@type": "SoftwareApplication", name: "Flutter apps", operatingSystem: "Android, iOS, macOS, Windows, Linux, Web", applicationCategory: "DeveloperApplication" },
    softwareRequirements: `Flutter ${fsfSnapshot.flutter} or newer`,
    license: "https://opensource.org/license/mit",
    datePublished: fsfSnapshot.firstRelease,
    dateModified: contentUpdatedAt > fsfSnapshot.date ? contentUpdatedAt : fsfSnapshot.date,
    author: { "@id": personId },
    maintainer: { "@id": personId },
    keywords: ["animated SVG", "Flutter", "SMIL", "CSS animation", "path morphing", "SVG filters", "SVGator", "flutter_svg", "Lottie alternative", "Dart"].join(", "),
  };
}
