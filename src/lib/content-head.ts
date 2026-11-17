/** Consistent leaf metadata for operational pages; never supplies a fabricated cover image. */
export function contentHead(title: string, description: string) {
  return { meta: [
    { title: `${title} — NINJA PROMAX` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — NINJA PROMAX` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] };
}