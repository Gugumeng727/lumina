function measureContent(text: string): number {
  const cjkCount = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const latinWords = text.replace(/[\u3400-\u9fff]/g, " ").match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) || [];
  return cjkCount + latinWords.length;
}

export function initArticleMeta(): void {
  document.querySelectorAll<HTMLElement>("[data-article-shell]").forEach((shell) => {
    const content = shell.querySelector<HTMLElement>("[data-article-content]");
    if (!content) return;
    const count = measureContent(content.textContent || "");
    const minutes = Math.max(1, Math.ceil(count / 400));

    shell.querySelectorAll<HTMLElement>("[data-word-count]").forEach((el) => {
      el.textContent = String(count);
    });
    shell.querySelectorAll<HTMLElement>("[data-reading-time]").forEach((el) => {
      el.textContent = String(minutes);
    });
  });
}
