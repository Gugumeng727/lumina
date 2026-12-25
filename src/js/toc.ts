export interface TocItem {
  id: string;
  text: string;
  level: number;
  children: TocItem[];
}

export interface TocResult {
  items: TocItem[];
  headings: HTMLElement[];
}

const HEADING_SELECTOR = "h2, h3";

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}\-_]+/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function collectToc(): TocResult {
  const content = document.querySelector<HTMLElement>("[data-article-content]");
  if (!content) return { items: [], headings: [] };

  const headingEls = Array.from(content.querySelectorAll<HTMLElement>(HEADING_SELECTOR));
  const used = new Set<string>();
  document.querySelectorAll<HTMLElement>("[id]").forEach((el) => used.add(el.id));

  const items: TocItem[] = [];
  const headings: HTMLElement[] = [];
  let currentH2: TocItem | null = null;

  for (const heading of headingEls) {
    const text = (heading.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!text) continue;

    let id = heading.id;
    if (!id) {
      const base = slugify(text) || "section";
      let candidate = base;
      let index = 2;
      while (used.has(candidate)) {
        candidate = `${base}-${index}`;
        index += 1;
      }
      id = candidate;
      heading.id = id;
    }
    used.add(id);

    const level = heading.tagName === "H2" ? 2 : 3;
    const item: TocItem = { id, text, level, children: [] };
    if (level === 2 || currentH2 === null) {
      items.push(item);
      if (level === 2) currentH2 = item;
    } else {
      currentH2.children.push(item);
    }
    headings.push(heading);
  }

  return { items, headings };
}

export function computeActiveHeading(headings: HTMLElement[], offset: number): string {
  let active = "";
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top - offset <= 0) {
      active = heading.id;
    } else {
      break;
    }
  }
  return active;
}
