import sanitizeHtml from "sanitize-html";

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "strike",
    "ul",
    "ol",
    "li",
    "a",
    "span",
    "div",
    "h2",
    "h3",
    "h4",
    "blockquote",
  ],
  allowedAttributes: {
    a: ["href", "name", "target", "rel"],
    span: ["style"],
    p: ["style"],
    div: ["style"],
    h2: ["style"],
    h3: ["style"],
    h4: ["style"],
    li: ["style"],
    blockquote: ["style"],
  },
  allowedStyles: {
    "*": {
      color: [/^#(0x)?[0-9a-f]+$/i, /^rgb/, /^rgba/, /^[a-z]+$/i],
      "background-color": [/^#(0x)?[0-9a-f]+$/i, /^rgb/, /^rgba/, /^[a-z]+$/i],
      "font-size": [/^\d+(\.\d+)?(px|rem|em|%)$/],
      "text-align": [/^(left|right|center|justify)$/],
      "text-decoration": [/^[\w\s-]+$/],
      "font-weight": [/^\d+$/, /^(normal|bold|bolder|lighter)$/],
      "font-style": [/^(normal|italic|oblique)$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      rel: "noopener noreferrer",
    }),
  },
};

export function plainTextFromHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h\d|li|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function htmlFromPlainText(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => {
      const escaped = block
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>");
      return `<p>${escaped}</p>`;
    })
    .join("");
}

export function sanitizeRichHtml(input: string) {
  const raw = (input || "").trim();
  if (!raw) return "";
  return sanitizeHtml(raw, OPTIONS).trim();
}
