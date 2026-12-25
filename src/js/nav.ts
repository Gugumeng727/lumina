function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed.length > 0 ? trimmed : "/";
}

export function initActiveNav(): void {
  const current = normalizePath(window.location.pathname);

  document.querySelectorAll<HTMLAnchorElement>("[data-nav-link]").forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#")) return;

    let target: string;
    try {
      target = normalizePath(new URL(href, window.location.href).pathname);
    } catch {
      return;
    }

    const active =
      target === "/" ? current === "/" : current === target || current.startsWith(`${target}/`);
    if (!active) return;

    link.setAttribute("aria-current", "page");
    link.classList.add("nav-link-active");
  });
}
