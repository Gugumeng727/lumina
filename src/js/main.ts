import "../css/main.css";
import { createApp, type Component } from "vue";
import ThemeToggle from "./components/ThemeToggle.vue";
import MobileNav from "./components/MobileNav.vue";
import SidebarDrawer from "./components/SidebarDrawer.vue";
import BackToTop from "./components/BackToTop.vue";
import ReadingProgress from "./components/ReadingProgress.vue";
import Toc from "./components/Toc.vue";
import ContentActions from "./components/ContentActions.vue";
import { initLightbox } from "./lightbox";
import { initActiveNav } from "./nav";
import { initRunningTime } from "./running-time";
import { initCarousels } from "./carousel";
import { initMobileSidebar } from "./mobile-sidebar";
import { initLinkApplications } from "./link-applications";
import { initArticleMeta } from "./article-meta";
import { initCursor } from "./cursor";
import { initNavIcons } from "./nav-icons";
import { initUserMenu } from "./user-menu";

function mountAll(selector: string, component: Component, props: Record<string, unknown> = {}): void {
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    createApp(component, props).mount(el);
  });
}

/* 搜索弹窗按需加载：首次打开时才加载组件并挂载，减少首屏脚本体积与初始化开销 */
let searchPending = false;

function ensureSearchDialog(): void {
  const host = document.querySelector<HTMLElement>("[data-search-dialog]");
  if (!host || host.dataset.mounted === "true" || searchPending) return;
  searchPending = true;
  void import("./components/SearchDialog.vue")
    .then(({ default: SearchDialog }) => {
      searchPending = false;
      host.dataset.mounted = "true";
      createApp(SearchDialog).mount(host);
      document.dispatchEvent(new CustomEvent("lumina:search-open"));
    })
    .catch(() => {
      searchPending = false;
    });
}

function isSearchMounted(): boolean {
  const host = document.querySelector<HTMLElement>("[data-search-dialog]");
  return host?.dataset.mounted === "true";
}

document.addEventListener("click", (event) => {
  if (isSearchMounted()) return;
  const target = event.target as Element | null;
  if (!target?.closest("[data-search-open]")) return;
  event.preventDefault();
  ensureSearchDialog();
});

document.addEventListener("keydown", (event) => {
  const isCombo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
  if (!isCombo || isSearchMounted()) return;
  event.preventDefault();
  ensureSearchDialog();
});

document.addEventListener("lumina:search-open", () => {
  if (!isSearchMounted()) ensureSearchDialog();
});

mountAll("[data-theme-toggle]", ThemeToggle);
mountAll("[data-mobile-nav]", MobileNav);
mountAll("[data-sidebar-drawer]", SidebarDrawer);
mountAll("[data-back-to-top]", BackToTop);
mountAll("[data-reading-progress]", ReadingProgress);

document.querySelectorAll<HTMLElement>("[data-content-actions]").forEach((el) => {
  createApp(ContentActions, {
    name: el.dataset.name ?? "",
    title: el.dataset.title ?? "",
    plural: el.dataset.plural ?? "posts",
    permalink: el.dataset.permalink ?? "",
    initialUpvote: Number(el.dataset.upvote) || 0,
    showLike: el.dataset.showLike !== "false",
    showFavorite: el.dataset.showFavorite !== "false",
  }).mount(el);
});

document.querySelectorAll<HTMLElement>("[data-toc], [data-toc-mobile]").forEach((el) => {
  createApp(Toc, { variant: el.hasAttribute("data-toc-mobile") ? "mobile" : "desktop" }).mount(el);
});

/* 仅当页面存在代码块时才按需加载高亮库（体积较大），避免列表页/首页下载与解析 */
if (document.querySelector(".prose pre")) {
  void import("./code-highlight").then(({ initCodeHighlight }) => {
    initCodeHighlight();
    void import("./code-copy").then(({ initCodeCopy }) => initCodeCopy());
  });
}

initLightbox();
initActiveNav();
initRunningTime();
initCarousels();
initMobileSidebar();
initLinkApplications();
initArticleMeta();
initCursor();
initNavIcons();
initUserMenu();
