import { getMessages } from "./config";
import { lockScroll, unlockScroll } from "./scroll-lock";

function openLightbox(img: HTMLImageElement): void {
  const messages = getMessages();

  const overlay = document.createElement("div");
  overlay.className = "lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", messages.lightboxClose);

  const preview = document.createElement("img");
  preview.src = img.currentSrc || img.src;
  preview.alt = img.alt || "";
  overlay.appendChild(preview);

  if (img.alt) {
    const caption = document.createElement("p");
    caption.className = "lightbox-caption";
    caption.textContent = img.alt;
    overlay.appendChild(caption);
  }

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "lightbox-close";
  closeBtn.setAttribute("aria-label", messages.lightboxClose);
  closeBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-5 w-5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"/></svg>';
  overlay.appendChild(closeBtn);

  const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : img;

  const close = (): void => {
    overlay.remove();
    unlockScroll();
    document.removeEventListener("keydown", onKeydown);
    if (trigger.isConnected) trigger.focus();
  };
  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key !== "Tab") return;

    // 焦点陷阱：只在弹层内部循环，避免焦点跑到背后的页面
    const focusable = overlay.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !overlay.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !overlay.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(overlay);
  lockScroll();
  closeBtn.focus();
}

export function initLightbox(): void {
  document.querySelectorAll<HTMLElement>("[data-article-content]").forEach((content) => {
    if (content.dataset.lightboxBound === "true") return;
    content.dataset.lightboxBound = "true";

    content.querySelectorAll("img").forEach((img) => {
      // 链接内的图片点击应遵循链接行为，不做放大
      if (img.closest("a")) return;
      img.classList.add("cursor-zoom-in");
      img.tabIndex = 0;
      img.addEventListener("click", () => openLightbox(img));
      img.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== "Space" && event.key !== " ") return;
        event.preventDefault();
        openLightbox(img);
      });
    });
  });
}
