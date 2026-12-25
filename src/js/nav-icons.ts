const NAV_ICON_CLASS = "h-4 w-4 shrink-0 object-contain";
const MENU_ICON_CLASS = "h-3.5 w-3.5 shrink-0 object-contain";
const ICONIFY_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/;

interface IconMap {
  byKey: Map<string, string>;
  byLabel: Map<string, string>;
}

function isImageSource(icon: string): boolean {
  return icon.startsWith("http") || icon.startsWith("//") || icon.startsWith("/");
}

function iconifyUrl(name: string): string {
  return `https://api.iconify.design/${name.replace(":", "/")}.svg`;
}

function createIcon(icon: string, sizeClass: string): HTMLElement {
  if (isImageSource(icon) || ICONIFY_PATTERN.test(icon)) {
    const image = document.createElement("img");
    image.src = isImageSource(icon) ? icon : iconifyUrl(icon);
    image.alt = "";
    image.loading = "lazy";
    image.className = sizeClass;
    if (!isImageSource(icon)) image.dataset.iconify = "";
    return image;
  }
  const element = document.createElement("i");
  element.className = `iconfont text-sm leading-none ${icon}`;
  return element;
}

function markIcon(element: HTMLElement): void {
  element.setAttribute("data-nav-icon", "");
  element.setAttribute("aria-hidden", "true");
}

function resolveIcon(link: HTMLAnchorElement, icons: IconMap): string | undefined {
  const key = link.dataset.menuKey?.trim();
  if (key) {
    const byKey = icons.byKey.get(key);
    if (byKey) return byKey;
  }
  // 手动填写的菜单名称（旧版本 Halo 没有菜单项资源名）按名称匹配
  return icons.byLabel.get((link.textContent ?? "").trim());
}

export function initNavIcons(): void {
  // 主题设置「导航图标」：菜单名称 + 图标，菜单名称来自 Halo 后台菜单
  const icons: IconMap = { byKey: new Map<string, string>(), byLabel: new Map<string, string>() };
  document.querySelectorAll<HTMLElement>("[data-nav-icons] [data-menu]").forEach((node) => {
    const menu = node.dataset.menu?.trim();
    const icon = node.dataset.icon?.trim();
    if (!menu || !icon) return;
    icons.byKey.set(menu, icon);
    icons.byLabel.set(menu, icon);
  });

  const applyIcon = (link: HTMLAnchorElement): void => {
    if (link.querySelector("[data-nav-icon]")) return;
    const icon = resolveIcon(link, icons);
    if (!icon) return;
    const element = createIcon(icon, NAV_ICON_CLASS);
    markIcon(element);
    link.classList.add("inline-flex", "items-center", "gap-1.5");
    link.prepend(element);
  };

  const iconsByLabel = new Map<string, string>();
  const desktop = document.querySelector<HTMLElement>("[data-nav-menu]");
  if (desktop) {
    desktop.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
      const icon = resolveIcon(link, icons);
      if (!icon) return;
      applyIcon(link);
      iconsByLabel.set((link.textContent ?? "").trim(), icon);
    });
  }

  const renderMenuIcon = (host: HTMLElement): void => {
    if (host.dataset.iconRendered) return;
    const icon = host.dataset.icon?.trim();
    if (!icon) return;
    host.dataset.iconRendered = "true";
    const element = createIcon(icon, MENU_ICON_CLASS);
    element.setAttribute("aria-hidden", "true");
    host.append(element);
  };

  document.querySelectorAll<HTMLElement>("[data-menu-icon]").forEach(renderMenuIcon);

  const mobile = document.querySelector<HTMLElement>("[data-mobile-nav]");
  if (!mobile) return;
  const applyToMobile = (): void => {
    // 移动端菜单会被 Teleport 到 body，需同时匹配抽屉内容
    document
      .querySelectorAll<HTMLAnchorElement>("[data-mobile-nav] a, #lumina-mobile-nav a")
      .forEach((link) => {
        const icon = iconsByLabel.get((link.textContent ?? "").trim());
        if (!icon || link.querySelector("[data-nav-icon]")) return;
        const element = createIcon(icon, NAV_ICON_CLASS);
        markIcon(element);
        link.classList.add("inline-flex", "items-center", "gap-1.5");
        link.prepend(element);
      });
  };
  applyToMobile();
  const observer = new MutationObserver(() => {
    applyToMobile();
    document.querySelectorAll<HTMLElement>("[data-menu-icon]").forEach(renderMenuIcon);
  });
  observer.observe(mobile, { childList: true, subtree: true });
  observer.observe(document.body, { childList: true });
}
