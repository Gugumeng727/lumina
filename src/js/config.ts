const useZh =
  typeof document !== "undefined" && (document.documentElement.lang || "").toLowerCase().startsWith("zh");

const DEFAULT_MESSAGES: LuminaMessages = {
  navHome: useZh ? "首页" : "Home",
  navMenu: useZh ? "菜单" : "Menu",
  navSearch: useZh ? "搜索" : "Search",
  navArchives: useZh ? "文章归档" : "Archives",
  navCategories: useZh ? "文章分类" : "Categories",
  navTags: useZh ? "标签云" : "Tags",
  sidebarTitle: useZh ? "侧边栏" : "Sidebar",
  sidebarClose: useZh ? "关闭侧边栏" : "Close sidebar",
  searchTitle: useZh ? "搜索文章" : "Search",
  searchPlaceholder: useZh ? "输入关键词搜索文章…" : "Type keywords to search posts…",
  searchHint: useZh ? "按 Esc 关闭 · 按 Enter 搜索" : "Press Esc to close · Enter to search",
  searchLoading: useZh ? "正在搜索…" : "Searching…",
  searchEmpty: useZh ? "没有找到与“[QUERY]”相关的内容" : "No results for “[QUERY]”",
  searchError: useZh ? "搜索服务暂时不可用，请稍后再试" : "Search is temporarily unavailable, please try again later.",
  searchResults: useZh ? "共 [COUNT] 条结果" : "[COUNT] results",
  backToTop: useZh ? "返回顶部" : "Back to top",
  themeToggle: useZh ? "切换配色模式" : "Switch color mode",
  themeAuto: useZh ? "跟随系统" : "Follow system",
  themeLight: useZh ? "浅色" : "Light",
  themeDark: useZh ? "深色" : "Dark",
  toc: useZh ? "目录" : "Table of contents",
  tocEmpty: useZh ? "没有目录内容" : "No headings found",
  copy: useZh ? "复制" : "Copy",
  copied: useZh ? "已复制" : "Copied",
  actionLike: useZh ? "点赞" : "Like",
  actionLiking: useZh ? "提交中…" : "Submitting…",
  actionLiked: useZh ? "已点赞" : "Liked",
  actionFavorite: useZh ? "收藏" : "Save",
  actionFavorited: useZh ? "已收藏" : "Saved",
  actionLikeError: useZh ? "点赞失败，请稍后重试" : "Unable to like this content. Please try again later.",
  actionFavoriteLoginTitle: useZh ? "请先登录" : "Sign in required",
  actionFavoriteLoginMessage: useZh
    ? "登录后才能收藏，请登录后再进行收藏。"
    : "Please sign in before saving this content.",
  actionFavoriteLoginConfirm: useZh ? "去登录" : "Sign in",
  actionCancel: useZh ? "取消" : "Cancel",
  lightboxClose: useZh ? "关闭图片预览" : "Close image preview",
  userLogin: useZh ? "登录" : "Sign in",
  userBio: useZh ? "专注技术，乐于分享" : "Focus on tech, love to share",
  userPublish: useZh ? "发布文章" : "New post",
  userPublishDesc: useZh ? "分享你的知识与见解" : "Share your knowledge and insights",
  userProfile: useZh ? "个人中心" : "Account",
  userProfileDesc: useZh ? "管理你的账号和资料" : "Manage your account and profile",
  userConsole: useZh ? "控制台" : "Console",
  userConsoleDesc: useZh ? "站点设置与数据管理" : "Site settings and data",
  userLogout: useZh ? "退出登录" : "Sign out",
  userLogoutDesc: useZh ? "安全退出当前账号" : "Sign out of the current account",
  carouselPause: useZh ? "暂停自动轮播" : "Pause slideshow",
  carouselPlay: useZh ? "播放自动轮播" : "Play slideshow",
};

const DEFAULT_ROUTES: LuminaRoutes = {
  home: "/",
  archives: "/archives",
  categories: "/categories",
  tags: "/tags",
};

export function getMessages(): LuminaMessages {
  const provided = typeof window !== "undefined" ? window.__LUMINA__?.messages : undefined;
  const merged = { ...DEFAULT_MESSAGES };
  if (provided) {
    for (const key of Object.keys(merged) as Array<keyof LuminaMessages>) {
      const value = provided[key];
      if (typeof value === "string" && value.length > 0) merged[key] = value;
    }
  }
  return merged;
}

export function getRoutes(): LuminaRoutes {
  const provided = typeof window !== "undefined" ? window.__LUMINA__?.routes : undefined;
  const merged = { ...DEFAULT_ROUTES };
  if (provided) {
    for (const key of Object.keys(merged) as Array<keyof LuminaRoutes>) {
      const value = provided[key];
      if (typeof value === "string" && value.length > 0) merged[key] = value;
    }
  }
  return merged;
}

export function getSearchApi(): string {
  const api = typeof window !== "undefined" ? window.__LUMINA__?.searchApi : undefined;
  return typeof api === "string" && api.length > 0 ? api : "/apis/api.content.halo.run/v1alpha1/posts";
}
