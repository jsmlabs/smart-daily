/* Minimal, dependency-free Markdown subset. User input is always escaped before markup. */
(function (root) {
  "use strict";
  function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function emphasis(value) {
    return value.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(?<![\w_])__(.+?)__(?![\w_])/g, "<strong>$1</strong>")
      .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
      .replace(/(?<![\w_])_([^_\n]+)_(?![\w_])/g, "<em>$1</em>")
      .replace(/~~(.+?)~~/g, "<del>$1</del>");
  }
  function inline(source) {
    const tokens = [];
    // Strip reserved token delimiters from input before generating placeholders.
    const text = String(source).replace(/[\u0001\u0002]/g, "\uFFFD");
    const pattern = /`([^`\n]+)`|\[([^\]\n]+)\]\((https?:\/\/[^\s<>"'()]+)\)/gi;
    let value = "", offset = 0;
    for (const match of text.matchAll(pattern)) {
      value += escapeHtml(text.slice(offset, match.index));
      const [, code, label, url] = match;
      tokens.push(code !== undefined ? `<code>${escapeHtml(code)}</code>`
        : `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${emphasis(escapeHtml(label))}</a>`);
      value += `\u0001${tokens.length - 1}\u0002`;
      offset = match.index + match[0].length;
    }
    value += escapeHtml(text.slice(offset));
    return emphasis(value).replace(/\u0001(\d+)\u0002/g, (_, i) => tokens[Number(i)]);
  }
  function render(source) {
    const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
    const parts = [];
    let paragraph = [], list = [], listType = "", fenced = false, fenceLines = [];
    function flushParagraph() {
      if (paragraph.length) parts.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
      paragraph = [];
    }
    function flushList() {
      if (list.length) parts.push(`<${listType}>${list.map((entry) => `<li>${inline(entry)}</li>`).join("")}</${listType}>`);
      list = []; listType = "";
    }
    for (const line of lines) {
      if (/^\s*```/.test(line)) {
        flushParagraph(); flushList();
        if (fenced) { parts.push(`<pre><code>${escapeHtml(fenceLines.join("\n"))}</code></pre>`); fenceLines = []; }
        fenced = !fenced; continue;
      }
      if (fenced) { fenceLines.push(line); continue; }
      if (!line.trim()) { flushParagraph(); flushList(); continue; }
      const heading = /^(#{1,4})\s+(.+)$/.exec(line);
      if (heading) {
        flushParagraph(); flushList();
        const level = heading[1].length;
        parts.push(`<h${level}>${inline(heading[2])}</h${level}>`); continue;
      }
      const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
      const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
      if (bullet || numbered) {
        flushParagraph();
        const nextType = bullet ? "ul" : "ol";
        if (listType && listType !== nextType) flushList();
        listType = nextType; list.push((bullet || numbered)[1]); continue;
      }
      flushList(); paragraph.push(line);
    }
    if (fenced) parts.push(`<pre><code>${escapeHtml(fenceLines.join("\n"))}</code></pre>`);
    flushParagraph(); flushList();
    return parts.join("");
  }
  const api = { render, escapeHtml };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SmartMarkdown = api;
})(typeof window !== "undefined" ? window : globalThis);
