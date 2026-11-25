const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { render } = require("../public/markdown.js");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const styles = fs.readFileSync(path.join(root, "public/styles.css"), "utf8");
assert.ok(html.indexOf('id="acceptance-tests-editor"') < html.indexOf('id="add-acceptance-test"'), "Add button must follow the last editor");
assert.match(styles, /\.acceptance-add-row/);
assert.doesNotMatch(app, /initializeMarkdownEditors|markdown-toolbar|markdown-preview|markdown-hint|Vorschau/);
assert.doesNotMatch(styles, /\.markdown-(?:toolbar|hint|preview)/);
assert.match(styles, /\.markdown-content/);
assert.match(app, /SmartMarkdown\.render\(test\.initialState\)/);
assert.match(app, /SmartMarkdown\.render\(value\)/);
assert.match(render("**Fett** *kursiv* ~~alt~~ `code`"), /<strong>Fett<\/strong> <em>kursiv<\/em> <del>alt<\/del> <code>code<\/code>/);
assert.match(render("# Titel\n\n- Eins\n- Zwei"), /<h1>Titel<\/h1>.*<ul><li>Eins<\/li><li>Zwei<\/li><\/ul>/);
assert.match(render("[Link](https://example.com?q=1&x=2)"), /rel="noopener noreferrer"/);
assert.ok(!render("[Angriff](javascript:alert(1))").includes("<a "));
for (const input of ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "**<iframe src=x>**", "```\n<script>\n```"]) {
  const output = render(input);
  assert.ok(!/<(?:script|img|iframe)(?:\s|>)/i.test(output), `Unsafe markup for ${input}`);
}
assert.match(render("Zeile 1\nZeile 2"), /Zeile 1<br>Zeile 2/);
console.log("Markdown and Acceptance UI tests: PASS");
