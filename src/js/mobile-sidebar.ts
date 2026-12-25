const MOBILE_QUERY = "(max-width: 1023.98px)";
const HIDDEN_CLASS = "hidden";
const SLOT_SELECTOR =
  "#lumina-sidebar-drawer [data-mobile-sidebar-slot], #lumina-mobile-nav [data-mobile-sidebar-slot]";

let park: HTMLElement | null = null;
let docked: HTMLElement | null = null;

function sidebarEl(): HTMLElement | null {
  return document.getElementById("sidebar");
}

function slotEl(): HTMLElement | null {
  return document.querySelector<HTMLElement>(SLOT_SELECTOR);
}

function wrapperEl(): HTMLElement | null {
  return document.getElementById("sidebar-slot");
}

function parkHost(): HTMLElement {
  if (!park) {
    park = document.createElement("div");
    park.hidden = true;
    park.setAttribute("data-sidebar-park", "");
    document.body.appendChild(park);
  }
  return park;
}

function dock(aside: HTMLElement, slot: HTMLElement): void {
  if (aside.parentElement !== slot) slot.appendChild(aside);
  aside.classList.remove(HIDDEN_CLASS);
  const wrapper = wrapperEl();
  if (wrapper) wrapper.classList.add(HIDDEN_CLASS);
  docked = slot;
}

function parkAside(aside: HTMLElement): void {
  const host = parkHost();
  if (aside.parentElement !== host) host.appendChild(aside);
  aside.classList.add(HIDDEN_CLASS);
  docked = null;
}

export function initMobileSidebar(): void {
  const aside = sidebarEl();
  if (!aside) return;

  const desktop = window.matchMedia("(min-width: 1024px)");
  const isMobile = (): boolean => !desktop.matches;

  const sync = (): void => {
    if (!isMobile()) {
      const wrapper = wrapperEl();
      if (wrapper && aside.parentElement !== wrapper) wrapper.appendChild(aside);
      aside.classList.remove(HIDDEN_CLASS);
      docked = null;
      return;
    }
    const slot = slotEl();
    if (slot) dock(aside, slot);
    else parkAside(aside);
  };

  // 菜单面板在打开时才创建、关闭即销毁，需要跟随它的出现与消失重新挂载
  const observer = new MutationObserver(() => {
    if (!isMobile()) return;
    const slot = slotEl();
    if (slot && slot !== docked) dock(aside, slot);
    else if (!slot && docked) parkAside(aside);
  });
  observer.observe(document.body, { childList: true });

  desktop.addEventListener("change", sync);
  sync();
}
