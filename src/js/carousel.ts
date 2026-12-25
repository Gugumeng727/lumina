import { getMessages } from "./config";

export function initCarousels(): void {
  const messages = getMessages();

  document.querySelectorAll<HTMLElement>("[data-home-carousel]").forEach((root) => {
    const track = root.querySelector<HTMLElement>("[data-carousel-track]");
    const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-carousel-slide]"));
    if (!track || slides.length < 2) return;
    const carouselTrack = track;

    const previous = root.querySelector<HTMLButtonElement>("[data-carousel-prev]");
    const next = root.querySelector<HTMLButtonElement>("[data-carousel-next]");
    const dots = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-carousel-dot]"));
    const toggle = root.querySelector<HTMLButtonElement>("[data-carousel-toggle]");
    const pauseIcon = root.querySelector<SVGElement>("[data-carousel-icon-pause]");
    const playIcon = root.querySelector<SVGElement>("[data-carousel-icon-play]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const autoplay = root.dataset.autoplay !== "false" && !reducedMotion.matches;
    const interval = Math.max(2000, Number(root.dataset.interval) || 5000);

    let index = 0;
    let timer = 0;
    let touchStartX = 0;
    let inView = true;
    let userPaused = false;

    function update(): void {
      carouselTrack.style.transform = `translateX(-${index * 100}%)`;
      slides.forEach((slide, slideIndex) => {
        const hidden = slideIndex !== index;
        slide.setAttribute("aria-hidden", String(hidden));
        slide.querySelectorAll<HTMLElement>("a, button").forEach((control) => {
          if (hidden) control.setAttribute("tabindex", "-1");
          else control.removeAttribute("tabindex");
        });
      });
      dots.forEach((dot, dotIndex) => {
        dot.setAttribute("aria-current", String(dotIndex === index));
      });
    }

    function goTo(target: number): void {
      index = (target + slides.length) % slides.length;
      update();
    }

    function stop(): void {
      if (!timer) return;
      window.clearInterval(timer);
      timer = 0;
    }

    function start(): void {
      if (!autoplay || userPaused || document.hidden || !inView || timer) return;
      timer = window.setInterval(() => goTo(index + 1), interval);
    }

    function restart(): void {
      stop();
      start();
    }

    if (autoplay && toggle) {
      const toggleButton = toggle;

      // 鼠标悬停、聚焦、滚出视口等临时暂停不应覆盖用户主动暂停
      function syncToggle(): void {
        toggleButton.setAttribute("aria-label", userPaused ? messages.carouselPlay : messages.carouselPause);
        pauseIcon?.toggleAttribute("hidden", userPaused);
        playIcon?.toggleAttribute("hidden", !userPaused);
      }

      toggleButton.hidden = false;
      syncToggle();
      toggleButton.addEventListener("click", () => {
        userPaused = !userPaused;
        syncToggle();
        restart();
      });
    }

    previous?.addEventListener("click", () => {
      goTo(index - 1);
      restart();
    });
    next?.addEventListener("click", () => {
      goTo(index + 1);
      restart();
    });
    dots.forEach((dot, dotIndex) => {
      dot.addEventListener("click", () => {
        goTo(dotIndex);
        restart();
      });
    });

    root.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      goTo(index + (event.key === "ArrowLeft" ? -1 : 1));
      restart();
    });
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", (event) => {
      // 焦点仍在轮播内部（例如从箭头移到指示点）时继续保持暂停
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
      start();
    });
    root.addEventListener("touchstart", (event) => {
      touchStartX = event.changedTouches[0]?.clientX ?? 0;
      stop();
    }, { passive: true });
    root.addEventListener("touchend", (event) => {
      const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      if (Math.abs(delta) >= 40) goTo(index + (delta < 0 ? 1 : -1));
      start();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    /* 滚出视口后暂停自动轮播，减少不可见区域的定时渲染 */
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      });
      observer.observe(root);
    }

    if (reducedMotion.matches) carouselTrack.style.transition = "none";
    update();
    start();
  });
}
