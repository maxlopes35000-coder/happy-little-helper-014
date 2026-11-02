/** Splits "/radar?aba=fontes" into a router target (path + search object). */
export function linkParts(href: string): { to: never; search?: never } {
  const [path, query] = href.split("?");
  if (!query) return { to: path as never };
  return { to: path as never, search: Object.fromEntries(new URLSearchParams(query)) as never };
}
