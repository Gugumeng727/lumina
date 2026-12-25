<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getMessages, getRoutes } from "../config";
import { lockScroll, unlockScroll } from "../scroll-lock";

interface NavItem {
  href: string;
  label: string;
  target?: string;
}

const messages = getMessages();
const routes = getRoutes();

const open = ref(false);
const items = ref<NavItem[]>([]);
const quickLinks = ref<NavItem[]>([]);
const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
let locked = false;
let lastFocused: HTMLElement | null = null;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function readMenu(): void {
  const seen = new Set<string>();
  const list: NavItem[] = [];

  document.querySelectorAll<HTMLAnchorElement>("[data-nav-link]").forEach((link) => {
    const href = link.getAttribute("href") ?? "";
    const label = (link.textContent ?? "").trim();
    if (!href || !label || seen.has(href)) return;
    seen.add(href);
    list.push({ href, label, target: link.getAttribute("target") ?? undefined });
  });

  if (!seen.has(routes.home)) {
    list.unshift({ href: routes.home, label: messages.navHome });
  }
  items.value = list;

  quickLinks.value = [
    { href: routes.archives, label: messages.navArchives },
    { href: routes.categories, label: messages.navCategories },
    { href: routes.tags, label: messages.navTags },
  ].filter((link) => !seen.has(link.href));
}

function close(): void {
  open.value = false;
}

function toggle(): void {
  open.value = !open.value;
}

function openSearch(): void {
  close();
  triggerRef.value?.focus();
  document.dispatchEvent(new CustomEvent("lumina:search-open"));
}

watch(open, (value) => {
  if (value) {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!locked) {
      locked = true;
      lockScroll();
    }
    void nextTick(() => {
      if (!open.value) return;
      panelRef.value?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    });
  } else {
    if (locked) {
      locked = false;
      unlockScroll();
    }
    const target = lastFocused?.isConnected ? lastFocused : triggerRef.value;
    target?.focus();
    lastFocused = null;
  }
});

function onKeydown(event: KeyboardEvent): void {
  if (!open.value) return;
  if (event.key === "Escape") {
    close();
    return;
  }
  if (event.key !== "Tab" || !panelRef.value) return;
  const focusable = panelRef.value.querySelectorAll<HTMLElement>(FOCUSABLE);
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !panelRef.value.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !panelRef.value.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

const desktop = window.matchMedia("(min-width: 1024px)");
function onBreakpoint(event: MediaQueryListEvent): void {
  if (event.matches) close();
}

onMounted(() => {
  readMenu();
  document.addEventListener("keydown", onKeydown);
  desktop.addEventListener("change", onBreakpoint);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  desktop.removeEventListener("change", onBreakpoint);
  if (locked) {
    locked = false;
    unlockScroll();
  }
});
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    class="icon-btn"
    :aria-label="messages.navMenu"
    :aria-expanded="open"
    aria-controls="lumina-mobile-nav"
    @click="toggle"
  >
    <svg v-if="!open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
    </svg>
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
    </svg>
  </button>

  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 top-16 z-30 bg-zinc-950/40 backdrop-blur-sm lg:hidden"
        aria-hidden="true"
        @click="close"
      ></div>
    </Transition>

    <Transition name="fade-slide">
      <div
        v-if="open"
        ref="panelRef"
        id="lumina-mobile-nav"
        class="fixed inset-x-3 top-[4.5rem] z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200/80 bg-white p-3 shadow-2xl lg:hidden dark:border-zinc-800 dark:bg-zinc-900"
        role="dialog"
        aria-modal="true"
        :aria-label="messages.navMenu"
      >
        <nav class="flex flex-col gap-0.5" :aria-label="messages.navMenu">
          <a
            v-for="item in items"
            :key="item.href"
            :href="item.href"
            :target="item.target"
            :rel="item.target === '_blank' ? 'noopener' : undefined"
            class="flex h-11 items-center rounded-xl px-3.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-white"
            @click="close"
          >
            {{ item.label }}
          </a>
        </nav>

        <template v-if="quickLinks.length > 0">
          <div class="my-2 border-t border-zinc-100 dark:border-zinc-800"></div>
          <nav class="flex flex-col gap-0.5" :aria-label="messages.navMenu">
            <a
              v-for="link in quickLinks"
              :key="link.href"
              :href="link.href"
              class="flex h-11 items-center rounded-xl px-3.5 text-sm text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
              @click="close"
            >
              {{ link.label }}
            </a>
          </nav>
        </template>

        <div class="my-2 border-t border-zinc-100 dark:border-zinc-800"></div>

        <div class="flex flex-col gap-0.5">
          <button
            type="button"
            class="flex h-11 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            @click="openSearch"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" stroke-linecap="round" />
            </svg>
            {{ messages.navSearch }}
          </button>
        </div>

        <!-- 列表类页面的侧边栏内容会挂载到这里 -->
        <div data-mobile-sidebar-slot class="mt-3"></div>
      </div>
    </Transition>
  </Teleport>
</template>
