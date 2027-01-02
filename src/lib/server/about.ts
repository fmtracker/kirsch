/**
 * Turns what someone wrote about themselves, Markdown with HTML in it, into HTML that is safe on
 * our pages: only the tags, attributes and styles listed here come through. The site's content
 * security policy, which runs no script but our own, is the second wall.
 */
import { Marked } from "marked";
import sanitize from "sanitize-html";
import { imageHosts } from "#lib/image-hosts.ts";

const markdown = new Marked({ gfm: true, breaks: true, async: false });

const color = /^(#[0-9a-f]{3,8}|[a-z]{3,20}|(rgb|hsl)a?\([\d\s.,%/]{1,40}\))$/i;
const length = /^\d{1,3}(\.\d{1,2})?(px|rem|%)$/;
const lengths =
  /^(auto|0|\d{1,3}(\.\d{1,2})?(px|rem|%))(\s+(auto|0|\d{1,3}(\.\d{1,2})?(px|rem|%))){0,3}$/;
// Without a letter that could spell a function, nothing in here can load an address.
const gradient =
  /^linear-gradient\((to (top|bottom|left|right)( (left|right))?|\d{1,3}deg)(,\s*(#[0-9a-f]{3,8}|(?!url)[a-z]{3,20})(\s+\d{1,3}%)?){2,8}\)$/i;
const word = (...words: string[]) => new RegExp(`^(${words.join("|")})$`);

const isImage = (source: string | undefined) => {
  const url = source && URL.canParse(source) ? new URL(source) : null;
  return url !== null && imageHosts.some((host) => host === url.origin);
};

/** One level down each, below the page's own h1 and h2. */
const heading = (level: number) => sanitize.simpleTransform(`h${Math.min(6, level + 2)}`, {});

const options: sanitize.IOptions = {
  allowedTags: [
    "p",
    "br",
    "hr",
    "h3",
    "h4",
    "h5",
    "h6",
    "div",
    "span",
    "blockquote",
    "pre",
    "code",
    "kbd",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "del",
    "ins",
    "mark",
    "small",
    "sub",
    "sup",
    "abbr",
    "ul",
    "ol",
    "li",
    "dl",
    "dt",
    "dd",
    "a",
    "img",
    "details",
    "summary",
    "figure",
    "figcaption",
    "table",
    "caption",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
  ],
  allowedAttributes: {
    "*": ["style"],
    a: ["href", "rel", "target", "title", "data-embed"],
    img: ["src", "alt", "width", "height", "loading", "referrerpolicy"],
    details: ["open"],
    ol: ["start"],
    td: ["colspan", "rowspan", "align"],
    th: ["colspan", "rowspan", "align"],
  },
  allowedSchemes: ["https", "http", "mailto"],
  allowProtocolRelative: false,
  // Nothing here can take text out of its place, cover the page or load an address.
  allowedStyles: {
    "*": {
      color: [color],
      "background-color": [color],
      background: [color, gradient],
      "text-align": [word("left", "center", "right", "justify")],
      "text-decoration": [word("none", "underline", "line-through")],
      "text-transform": [word("none", "uppercase", "lowercase", "capitalize")],
      "font-size": [/^\d{1,2}(\.\d{1,2})?px$/, /^[0-4](\.\d{1,2})?rem$/],
      "font-weight": [word("normal", "bold", "[1-9]00")],
      "font-style": [word("normal", "italic")],
      "letter-spacing": [/^\d(\.\d{1,2})?px$/],
      "line-height": [/^[1-3](\.\d{1,2})?$/],
      border: [/^\d{1,2}px (solid|dashed|dotted|double) (#[0-9a-f]{3,8}|[a-z]{3,20})$/i],
      "border-radius": [length],
      padding: [lengths],
      margin: [lengths],
      width: [length],
      "max-width": [length],
      display: [word("block", "inline-block", "flex")],
      "flex-wrap": [word("wrap")],
      "justify-content": [
        word("center", "flex-start", "flex-end", "space-between", "space-around"),
      ],
      "align-items": [word("center", "flex-start", "flex-end", "stretch")],
      gap: [length],
      flex: [/^[1-9]$/],
    },
  },
  transformTags: {
    h1: heading(1),
    h2: heading(2),
    h3: heading(3),
    h4: heading(4),
    h5: heading(5),
    h6: heading(6),
    center: (_, { style = "" }) => ({
      tagName: "div",
      attribs: { style: `${style};text-align:center` },
    }),
    a: (tagName, { href = "", style = "" }) => ({
      tagName,
      attribs: { href, style, rel: "nofollow noopener noreferrer ugc", target: "_blank" },
    }),
    // A page in the page stays a link until the reader asks for it: its server would see who visits.
    // `embeds` then puts it in a sandbox, where it can run its scripts and reach nothing of ours.
    iframe: (_, { src = "", title = "", width = "", height = "" }): sanitize.Tag => {
      const url = URL.canParse(src) ? new URL(src) : null;
      if (url?.protocol !== "https:") return { tagName: "span", attribs: {} };
      const size = /^[1-9]\d{0,3}$/;
      return {
        tagName: "a",
        attribs: {
          href: url.href,
          rel: "nofollow noopener noreferrer ugc",
          target: "_blank",
          title: title || url.host,
          "data-embed": size.test(width) && size.test(height) ? `${width}/${height}` : "16/10",
        },
        text: `▶ Load ${title || "the page"} from ${url.host}`,
      };
    },
    // A picture from anywhere else becomes a link to it.
    img: (tagName, { src = "", alt = "", width = "", height = "", style = "" }): sanitize.Tag =>
      isImage(src)
        ? {
            tagName,
            attribs: {
              src,
              alt,
              width,
              height,
              style,
              loading: "lazy",
              referrerpolicy: "no-referrer",
            },
          }
        : {
            tagName: "a",
            attribs: { href: src, rel: "nofollow noopener noreferrer ugc", target: "_blank" },
            text: alt || src,
          },
  },
  nestingLimit: 40,
};

/** Text of someone else's page: no HTML, no pictures, and nothing that is larger than the rest. */
const plainMarkdown = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  tokenizer: { table: () => undefined },
  renderer: {
    html: ({ text }) => escape(text),
    heading({ tokens }) {
      return `<p><strong>${this.parser.parseInline(tokens)}</strong></p>`;
    },
    image: ({ href, text }) => `<a href="${escape(href)}">${escape(text || href)}</a>`,
  },
});

const shoutOptions: sanitize.IOptions = {
  allowedTags: [
    "p",
    "br",
    "hr",
    "strong",
    "em",
    "del",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
  ],
  allowedAttributes: { a: ["href", "rel", "target"], ol: ["start"] },
  allowedSchemes: ["https", "http", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, { href = "" }) => ({
      tagName,
      attribs: { href, rel: "nofollow noopener noreferrer ugc", target: "_blank" },
    }),
  },
  nestingLimit: 20,
};

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text: string) => text.replace(/[&<>"]/g, (character) => entities[character]!);

function render(source: string, parser: Marked, allowed: sanitize.IOptions): string {
  let html: string;
  try {
    html = parser.parse(source, { async: false });
  } catch {
    // Quotes nested by the thousand overflow the parser. Such a text shows as it was typed.
    html = `<p>${escape(source)}</p>`;
  }
  return sanitize(html, allowed);
}

/** A text always gives the same HTML, and rendering a long one holds up every other visitor. */
function remembered(work: (source: string) => string): (source: string) => string {
  const known = new Map<string, string>();
  return (source) => {
    let html = known.get(source);
    if (html === undefined) {
      html = work(source);
      if (known.size >= 200) known.clear();
      known.set(source, html);
    }
    return html;
  };
}

export const renderAbout = remembered((source) => render(source, markdown, options));

/** What someone wrote on a profile: the formatting of Markdown, with any HTML shown as typed. */
export const renderShout = remembered((source) => render(source, plainMarkdown, shoutOptions));
