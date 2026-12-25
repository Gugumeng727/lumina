import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import scss from "highlight.js/lib/languages/scss";
import less from "highlight.js/lib/languages/less";
import json from "highlight.js/lib/languages/json";
import yaml from "highlight.js/lib/languages/yaml";
import bash from "highlight.js/lib/languages/bash";
import shell from "highlight.js/lib/languages/shell";
import python from "highlight.js/lib/languages/python";
import java from "highlight.js/lib/languages/java";
import kotlin from "highlight.js/lib/languages/kotlin";
import go from "highlight.js/lib/languages/go";
import rust from "highlight.js/lib/languages/rust";
import php from "highlight.js/lib/languages/php";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import sql from "highlight.js/lib/languages/sql";
import markdown from "highlight.js/lib/languages/markdown";
import diff from "highlight.js/lib/languages/diff";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import ini from "highlight.js/lib/languages/ini";
import plaintext from "highlight.js/lib/languages/plaintext";

const LANGUAGES: Record<string, Parameters<typeof hljs.registerLanguage>[1]> = {
  javascript,
  typescript,
  xml,
  css,
  scss,
  less,
  json,
  yaml,
  bash,
  shell,
  python,
  java,
  kotlin,
  go,
  rust,
  php,
  c,
  cpp,
  csharp,
  sql,
  markdown,
  diff,
  dockerfile,
  ini,
  plaintext,
};

Object.entries(LANGUAGES).forEach(([name, definition]) => hljs.registerLanguage(name, definition));

const AUTO_DETECT_LANGS = Object.keys(LANGUAGES).filter((name) => name !== "plaintext");

export function initCodeHighlight(): void {
  document.querySelectorAll<HTMLElement>("[data-article-content] pre code").forEach((block) => {
    const pre = block.parentElement;
    if (!pre || pre.dataset.highlighted === "true") return;

    const text = block.textContent || "";
    if (!text.trim()) return;

    const langClass = [...block.classList].find((name) => /^language-/i.test(name));
    let lang = langClass ? langClass.replace(/^language-/i, "").toLowerCase() : "";
    if (lang && !hljs.getLanguage(lang)) lang = "";

    try {
      if (lang) {
        block.innerHTML = hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
        pre.dataset.lang = lang;
      } else if (text.length >= 24) {
        const result = hljs.highlightAuto(text, AUTO_DETECT_LANGS);
        block.innerHTML = result.value;
        if (result.language) pre.dataset.lang = result.language;
      }
      block.classList.add("hljs");
      pre.dataset.highlighted = "true";
    } catch {
      // 高亮失败时保持原始代码展示
    }
  });
}
