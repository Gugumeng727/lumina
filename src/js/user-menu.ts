import { getMessages } from "./config";
import { getCurrentUser, type UserSpec } from "./auth";

const ICONS = {
  publish:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" stroke-linecap="round" stroke-linejoin="round"/><path d="m14 6 4 4" stroke-linecap="round"/></svg>',
  profile:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" stroke-linecap="round"/></svg>',
  console:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3.4"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03Z" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M14 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7" stroke-linecap="round" stroke-linejoin="round"/><path d="m17 8 4 4-4 4M9 12h12" stroke-linecap="round" stroke-linejoin="round"/></svg>',
} as const;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function avatarNode(spec: UserSpec, className: string): HTMLElement {
  if (spec.avatar) {
    const image = element("img", className);
    image.src = spec.avatar;
    image.alt = "";
    image.loading = "lazy";
    return image;
  }
  const fallback = element("span", `${className} user-menu-avatar-letter`);
  const name = (spec.displayName || "L").trim();
  fallback.textContent = name.slice(0, 1).toUpperCase();
  return fallback;
}

function menuItem(
  href: string,
  icon: string,
  tone: string,
  title: string,
  description: string,
): HTMLAnchorElement {
  const link = element("a", "user-menu-item");
  link.href = href;
  const badge = element("span", `user-menu-icon ${tone}`);
  badge.innerHTML = icon;
  const text = element("span", "user-menu-item-text");
  const strong = element("strong");
  strong.textContent = title;
  const small = element("small");
  small.textContent = description;
  text.append(strong, small);
  link.append(badge, text);
  return link;
}

let menuListeners: AbortController | null = null;

function buildMenu(root: HTMLElement, spec: UserSpec): void {
  const messages = getMessages();
  const profileUrl = root.dataset.profileUrl || "/uc";

  const wrapper = element("div", "user-menu");
  const trigger = element("button", "user-menu-trigger");
  trigger.type = "button";
  trigger.setAttribute("aria-haspopup", "true");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", spec.displayName || messages.userProfile);
  trigger.append(avatarNode(spec, "user-menu-avatar"));

  const panel = element("div", "user-menu-panel");

  const head = element("a", "user-menu-head");
  head.href = profileUrl;
  head.append(avatarNode(spec, "user-menu-head-avatar"));
  const headText = element("span", "user-menu-head-text");
  const name = element("strong");
  name.textContent = spec.displayName || messages.userProfile;
  const bio = element("small");
  bio.textContent = spec.bio || messages.userBio;
  headText.append(name, bio);
  head.append(headText);

  const group = element("nav", "user-menu-group");
  group.append(
    menuItem(
      root.dataset.editorUrl || "/console/posts/editor",
      ICONS.publish,
      "is-green",
      messages.userPublish,
      messages.userPublishDesc,
    ),
    menuItem(profileUrl, ICONS.profile, "is-green", messages.userProfile, messages.userProfileDesc),
    menuItem(
      root.dataset.consoleUrl || "/console",
      ICONS.console,
      "is-purple",
      messages.userConsole,
      messages.userConsoleDesc,
    ),
  );

  const logout = menuItem(
    root.dataset.logoutUrl || "/logout",
    ICONS.logout,
    "is-red",
    messages.userLogout,
    messages.userLogoutDesc,
  );
  logout.classList.add("is-danger");
  logout.addEventListener("click", () => {
    wrapper.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  });

  panel.append(head, element("div", "user-menu-divider"), group, element("div", "user-menu-divider"), logout);
  wrapper.append(trigger, panel);

  const close = (): void => {
    wrapper.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  };

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = wrapper.classList.toggle("is-open");
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
  });

  menuListeners?.abort();
  menuListeners = new AbortController();
  document.addEventListener(
    "click",
    (event) => {
      if (!wrapper.contains(event.target as Node)) close();
    },
    { signal: menuListeners.signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") close();
    },
    { signal: menuListeners.signal },
  );

  root.replaceChildren(wrapper);
}

export function initUserMenu(): void {
  const root = document.querySelector<HTMLElement>("[data-user-menu]");
  if (!root) return;
  const api = root.dataset.userApi;
  if (!api) return;

  // 未登录时的默认入口（登录链接），退出登录或未登录时还原为它
  const signedOutMarkup = root.innerHTML;

  const resetSignedOut = (): void => {
    menuListeners?.abort();
    menuListeners = null;
    root.innerHTML = signedOutMarkup;
  };

  const load = async (): Promise<void> => {
    const spec = await getCurrentUser(api);
    if (!spec) {
      resetSignedOut();
      return;
    }
    buildMenu(root, spec);
  };

  // 从缓存恢复（如退出登录后返回、浏览器后退）时重新校验登录态
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    resetSignedOut();
    void load();
  });

  void load();
}
