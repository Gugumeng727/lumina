<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getMessages } from "../config";
import { lockScroll, unlockScroll } from "../scroll-lock";

const messages = getMessages();
const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
let locked = false;
let lastFocused: HTMLElement | null = null;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function close(): void {
  open.value = false;
}

function toggle(): void {
  open.value = !open.value;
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
    class="fixed right-2 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-600 shadow-[0_10px_28px_-12px_rgb(0_0_0/0.35)] backdrop-blur transition hover:border-[var(--accent-border)] hover:text-[var(--accent)] lg:hidden dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300"
    :aria-label="messages.sidebarTitle"
    :aria-expanded="open"
    aria-controls="lumina-sidebar-drawer"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h10" stroke-linecap="round" />
    </svg>
  </button>

  <Teleport to="body">
    <Transition name="fade">
      <div
        v-show="open"
        class="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-sm lg:hidden"
        aria-hidden="true"
        @click="close"
      ></div>
    </Transition>

    <Transition name="fade-slide">
      <aside
        v-show="open"
        ref="panelRef"
        id="lumina-sidebar-drawer"
        class="fixed inset-y-0 right-0 z-[60] flex w-[min(20rem,86vw)] flex-col gap-4 overflow-y-auto overscroll-contain border-l border-zinc-200 bg-white p-4 pb-10 shadow-2xl lg:hidden dark:border-zinc-800 dark:bg-zinc-950"
        role="dialog"
        aria-modal="true"
        :aria-label="messages.sidebarTitle"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{{ messages.sidebarTitle }}</span>
          <button type="button" class="icon-btn" :aria-label="messages.sidebarClose" @click="close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        <!-- 侧边栏内容由脚本挂载到这里 -->
        <div data-mobile-sidebar-slot class="flex flex-col gap-4"></div>
      </aside>
    </Transition>
  </Teleport>
</template>
