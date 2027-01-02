import { expect, test } from "vite-plus/test";
import { renderAbout, renderShout } from "./about.ts";

test("Markdown and harmless HTML come through", () => {
  expect(renderAbout("# Hi\n\n**bold** and\nnext ~~old~~")).toBe(
    "<h3>Hi</h3>\n<p><strong>bold</strong> and<br />next <del>old</del></p>\n",
  );
  expect(renderAbout('<center style="color: #58bfff">me</center>')).toBe(
    '<div style="color:#58bfff;text-align:center">me</div>',
  );
  expect(renderAbout("<details><summary>More</summary>text</details>")).toBe(
    "<details><summary>More</summary>text</details>",
  );
  expect(
    renderAbout('<div style="background: linear-gradient(90deg, #ff8f85, gold 50%)">x</div>'),
  ).toBe('<div style="background:linear-gradient(90deg, #ff8f85, gold 50%)">x</div>');
});

test("a link opens elsewhere and is not vouched for", () => {
  expect(renderAbout("[me](https://example.com)")).toBe(
    '<p><a href="https://example.com" rel="nofollow noopener noreferrer ugc" target="_blank">me</a></p>\n',
  );
});

test("pictures come from known hosts only, and others become links", () => {
  expect(renderAbout("![cat](https://i.imgur.com/a.png)")).toBe(
    '<p><img src="https://i.imgur.com/a.png" alt="cat" loading="lazy" referrerpolicy="no-referrer" /></p>\n',
  );
  for (const source of [
    "https://tracker.example/a.png",
    "http://i.imgur.com/a.png",
    "https://i.imgur.com.evil.example/a.png",
    "https://i.imgur.com@evil.example/a.png",
  ]) {
    const html = renderAbout(`<img src="${source}" alt="cat">`);
    expect(html).not.toContain("<img");
    expect(html).toContain(">cat</a>");
  }
});

test.each([
  "<script>alert(1)</script>",
  "<img src=x onerror=alert(1)>",
  '<img src="https://i.imgur.com/a.png" onload="alert(1)">',
  '<a href="javascript:alert(1)">x</a>',
  "[x](javascript:alert(1))",
  "[x](jAvAsCrIpT&colon;alert(1))",
  '<a href="java\tscript:alert(1)">x</a>',
  '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  "<svg><script>alert(1)</script></svg>",
  "<svg onload=alert(1)>",
  "<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>",
  '<iframe src="https://evil.example"></iframe>',
  '<form action="/logout" method="post"><button>free</button><input></form>',
  "<style>body{display:none}</style>",
  '<link rel="stylesheet" href="https://evil.example">',
  '<meta http-equiv="refresh" content="0;url=https://evil.example">',
  '<base href="https://evil.example">',
  '<div id="site-footer" class="fixed inset-0" onclick="alert(1)">x</div>',
  '<div style="position:fixed;inset:0;z-index:99">x</div>',
  '<div style="background:url(https://evil.example/a)">x</div>',
  '<div style="background: linear-gradient(90deg, url(x), red)">x</div>',
  '<div style="margin:-900px">x</div>',
  '<div style="color:red;}body{display:none">x</div>',
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
  "<!--><img src=x onerror=alert(1)>-->",
])("nothing dangerous is left of %s", (source) => {
  const html = renderAbout(source);
  expect(html).not.toMatch(
    /<(script|style|iframe|form|input|button|svg|math|link|meta|base|noscript|img src="x)/i,
  );
  expect(html.replaceAll(/&lt;[\s\S]*?&gt;/g, "")).not.toMatch(
    /<[^>]*(\son\w+=|javascript:|data:|\sid=|\sclass=|position|inset|z-index|url\(|-900px|display:none)/i,
  );
});

test("an embedded page waits for the reader, who is told whose it is", () => {
  expect(
    renderAbout(
      '<iframe src="https://doom.example/play" title="Doom" width="640" height="400"></iframe>',
    ),
  ).toBe(
    '<a href="https://doom.example/play" rel="nofollow noopener noreferrer ugc" target="_blank" title="Doom" data-embed="640/400">▶ Load Doom from doom.example</a>',
  );
});

test("an embedded page cannot add markup, bring its own attributes or come without https", () => {
  const html = renderAbout(
    '<iframe src="https://a.example" title=\'"><img src=x onerror=alert(1)>\' sandbox="allow-same-origin" allow="camera" srcdoc="<script>alert(1)</script>"></iframe>',
  );
  expect(html).not.toMatch(/<img|<script|sandbox=|allow=|srcdoc=/);
  expect(html).toContain("&lt;img src=x");
  for (const src of ["http://a.example", "javascript:alert(1)", "data:text/html,x", "/logout", ""])
    expect(renderAbout(`<iframe src="${src}"></iframe>`)).not.toContain("<a");
  expect(renderAbout('<a href="https://a.example" data-embed="1/1">x</a>')).not.toContain(
    "data-embed",
  );
});

test.each(["> ", "[", "*a ", "<div>", "- ", "![", "`", "<a href='", "|a", "&#"])(
  "10,000 characters of %j are done quickly",
  (part) => {
    const start = performance.now();
    renderAbout(part.repeat(10_000 / part.length));
    expect(performance.now() - start).toBeLessThan(1500);
  },
);

test("a shout has the formatting of Markdown", () => {
  expect(renderShout("+rep **great** *taste*\nsecond ~~line~~")).toBe(
    "<p>+rep <strong>great</strong> <em>taste</em><br />second <del>line</del></p>\n",
  );
  expect(renderShout("I <3 this & that")).toBe("<p>I &lt;3 this &amp; that</p>\n");
  expect(renderShout("# Loud")).toBe("<p><strong>Loud</strong></p>");
  expect(renderShout("[me](https://example.com)")).toBe(
    '<p><a href="https://example.com" rel="nofollow noopener noreferrer ugc" target="_blank">me</a></p>\n',
  );
});

test("a shout shows HTML as typed, and a picture as a link", () => {
  expect(renderShout("<b>hi</b>")).toBe("<p>&lt;b&gt;hi&lt;/b&gt;</p>\n");
  expect(renderShout("![cat](https://i.imgur.com/a.png)")).toBe(
    '<p><a href="https://i.imgur.com/a.png" rel="nofollow noopener noreferrer ugc" target="_blank">cat</a></p>\n',
  );
  expect(renderShout('![a" onmouseover="x](https://example.com/"onclick="y)')).not.toMatch(
    /<[^>]*\son\w+=/,
  );
});

test.each([
  "<script>alert(1)</script>",
  '<div style="position:fixed;inset:0">\n\nx',
  "<img src=x onerror=alert(1)>",
  "[x](javascript:alert(1))",
  "![x](javascript:alert(1))",
  "[x](data:text/html,<script>alert(1)</script>)",
  "<svg/onload=alert(1)>",
  "`</code><script>alert(1)</script>`",
  "> ".repeat(500),
])("nothing unsafe comes out of the shout %s", (source) => {
  const html = renderShout(source);
  expect(html).not.toMatch(/<(script|img|svg|div|style)/i);
  expect(html).not.toMatch(/href="(javascript|data)/i);
  expect(html).not.toMatch(/<[^>]*\s(style|on\w+)=/i);
});
