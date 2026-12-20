/**
 * Small markdown-to-HTML renderer for blog posts written in src/lib/blog-posts.ts.
 * Content is authored in this repo (trusted), so it is not sanitised.
 *
 * Supports: ## / ### headings, paragraphs, - and 1. lists, **bold**, *italic*,
 * [links](url), --- rules and simple | pipe | tables.
 * Proper paragraphs, lists and tables matter for search: Google and AI
 * assistants lift answers from well-structured HTML.
 */

const H2 = "text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight mt-8 mb-4";
const H3 = "text-xl font-semibold text-neutral-900 tracking-tight mt-6 mb-3";
const A = "text-[#ef4d23] font-medium underline underline-offset-2 hover:opacity-80";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

function inline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) => {
      const external = /^https?:\/\//.test(href) && !href.includes("lumenandco.in");
      const rel = external ? ' target="_blank" rel="noopener"' : "";
      return `<a href="${href}" class="${A}"${rel}>${label}</a>`;
    });
}

function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "))}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const cls = list.type === "ul" ? "list-disc" : "list-decimal";
      out.push(
        `<${list.type} class="${cls} pl-6 space-y-2">${list.items
          .map((i) => `<li>${inline(i)}</li>`)
          .join("")}</${list.type}>`,
      );
      list = null;
    }
  };
  const flush = () => {
    flushPara();
    flushList();
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      flush();
      continue;
    }

    let m: RegExpMatchArray | null;
    if ((m = line.match(/^###\s+(.*)$/))) {
      flush();
      out.push(`<h3 id="${slugify(m[1])}" class="${H3}">${inline(m[1])}</h3>`);
    } else if ((m = line.match(/^##\s+(.*)$/))) {
      flush();
      out.push(`<h2 id="${slugify(m[1])}" class="${H2}">${inline(m[1])}</h2>`);
    } else if (/^---+$/.test(line)) {
      flush();
      out.push('<hr class="my-6 border-neutral-200" />');
    } else if (line.startsWith("|") && lines[i + 1]?.trim().match(/^\|?\s*:?-{3,}/)) {
      flush();
      const head = cells(line);
      i++; // skip separator
      const rows: string[][] = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
        rows.push(cells(lines[++i]));
      }
      out.push(
        `<div class="overflow-x-auto"><table class="w-full text-left text-sm border-collapse"><thead><tr>${head
          .map((h) => `<th class="border-b border-neutral-300 py-2 pr-4 font-semibold text-neutral-900">${inline(h)}</th>`)
          .join("")}</tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr>${r.map((c) => `<td class="border-b border-neutral-100 py-2 pr-4 align-top">${inline(c)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody></table></div>`,
      );
    } else if ((m = line.match(/^[-*]\s+(.*)$/))) {
      flushPara();
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = line.match(/^\d+\.\s+(.*)$/))) {
      flushPara();
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(m[1]);
    } else if (list && /^\s{2,}/.test(raw)) {
      // continuation line of a list item
      list.items[list.items.length - 1] += " " + line;
    } else {
      flushList();
      para.push(line);
    }
  }
  flush();
  return out.join("\n");
}
