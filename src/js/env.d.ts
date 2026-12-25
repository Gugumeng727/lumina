/// <reference types="vite/client" />

interface LuminaRoutes {
  home: string;
  archives: string;
  categories: string;
  tags: string;
}

interface LuminaMessages {
  navHome: string;
  navMenu: string;
  navSearch: string;
  navArchives: string;
  navCategories: string;
  navTags: string;
  sidebarTitle: string;
  sidebarClose: string;
  searchTitle: string;
  searchPlaceholder: string;
  searchHint: string;
  searchLoading: string;
  searchEmpty: string;
  searchError: string;
  searchResults: string;
  backToTop: string;
  themeToggle: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  toc: string;
  tocEmpty: string;
  copy: string;
  copied: string;
  actionLike: string;
  actionLiking: string;
  actionLiked: string;
  actionFavorite: string;
  actionFavorited: string;
  actionLikeError: string;
  actionFavoriteLoginTitle: string;
  actionFavoriteLoginMessage: string;
  actionFavoriteLoginConfirm: string;
  actionCancel: string;
  lightboxClose: string;
  userLogin: string;
  userBio: string;
  userPublish: string;
  userPublishDesc: string;
  userProfile: string;
  userProfileDesc: string;
  userConsole: string;
  userConsoleDesc: string;
  userLogout: string;
  userLogoutDesc: string;
  carouselPause: string;
  carouselPlay: string;
}

interface LuminaConfig {
  searchApi?: string;
  routes?: Partial<LuminaRoutes>;
  messages?: Partial<LuminaMessages>;
}

interface Window {
  __LUMINA__?: LuminaConfig;
}
