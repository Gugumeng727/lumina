<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getMessages, getRoutes, getSearchApi } from "../config";
import { lockScroll, unlockScroll } from "../scroll-lock";

interface SearchHit {
  title: string;
  url: string;
  excerpt: string;
  date: string;
  categories: string[];
}

const messages = getMessages();
const routes = getRoutes();
const searchApi = getSearchApi();

const open = ref(false);
const keyword = ref("");
const loading = ref(false);
const error = ref(false);
const searched = ref(false);
const items = ref<SearchHit[]>([]);
const total = ref(0);
const activeIndex = ref(-1);
const inputRef = ref<HTMLInputElement | null>(null);
const dialogRef = ref<HTMLElement | null>(null);

let debounceTimer = 0;
let controller: AbortController | null = null;
let lastFocused: HTMLElement | null = null;
let locked = false;

const quickLinks = computed(() => [
  { href: routes.home, label: messages.navHome },
  { href: routes.archives, label: messages.navArchives },
  { href: routes.categories, label: messages.navCategories },
  { href: routes.tags, label: messages.navTags },
]);

const emptyText = computed(() => messages.searchEmpty.replace("[QUERY]", keyword.value.trim()));
const resultSummary = computed(() => messages.searchResults.replace("[COUNT]", String(total.value)));
const statusText = computed(() => {
  if (loading.value) return messages.searchLoading;
  if (error.value) return messages.searchError;
  if (!searched.value) return "";
  return items.value.length > 0 ? resultSummary.value : emptyText.value;
});

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function normalizeResults(payload: unknown): { items: SearchHit[]; total: number } {
  const root = asRecord(payload);
  const list = Array.isArray(payload)
    ? payload
    : asArray(root?.items).length > 0
      ? asArray(root?.items)
      : asArray(root?.posts).length > 0
        ? asArray(root?.posts)
        : asArray(root?.data);

  const parsedTotal = root?.total;
  const totalCount = typeof parsedTotal === "number" ? parsedTotal : list.length;
  const hits: SearchHit[] = [];

  for (const raw of list) {
    const entry = asRecord(raw);
    if (!entry) continue;
    const candidate = asRecord(entry.post) ?? asRecord(entry.postVo) ?? entry;
    const spec = asRecord(candidate.spec) ?? {};
    const status = asRecord(candidate.status) ?? {};
    const metadata = asRecord(candidate.metadata) ?? {};

    const title = asString(spec.title) || asString(entry.title);
    const permalink = asString(status.permalink) || asString(candidate.permalink) || asString(entry.permalink);
    const name = asString(metadata.name) || asString(candidate.name);
    const url = permalink || (name ? `/archives/${name}` : "");
    const excerpt =
      asString(status.excerpt) || asString(candidate.excerpt) || asString(entry.excerpt);
    const publishTime = asString(spec.publishTime) || asString(candidate.publishTime);

    const categoryNames = new Set<string>();
    for (const category of [...asArray(entry.categories), ...asArray(candidate.categories)]) {
      const record = asRecord(category);
      const label = asString(asRecord(record?.spec)?.displayName) || asString(record?.displayName);
      if (label) categoryNames.add(label);
    }

    if (!title || !url) continue;
    hits.push({
      title,
      url,
      excerpt,
      date: publishTime.slice(0, 10),
      categories: [...categoryNames],
    });
  }

  return { items: hits, total: totalCount };
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function highlight(text: string): string {
  const safe = escapeHtml(text);
  const needle = keyword.value.trim();
  if (!needle) return safe;
  const pattern = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  try {
    return safe.replace(new RegExp(pattern, "gi"), (match) => `<mark>${match}</mark>`);
  } catch {
    return safe;
  }
}

function clearTimer(): void {
  if (debounceTimer) {
    window.clearTimeout(debounceTimer);
    debounceTimer = 0;
  }
}

function resetResults(): void {
  controller?.abort();
  controller = null;
  loading.value = false;
  error.value = false;
  searched.value = false;
  items.value = [];
  total.value = 0;
  activeIndex.value = -1;
}

async function search(): Promise<void> {
  const query = keyword.value.trim();
  if (!query) {
    resetResults();
    return;
  }

  const local = new AbortController();
  controller?.abort();
  controller = local;

  loading.value = true;
  error.value = false;
  searched.value = true;
  activeIndex.value = -1;

  try {
    const url = `${searchApi}?keyword=${encodeURIComponent(query)}&page=1&size=8`;
    const response = await fetch(url, {
      signal: local.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (controller !== local) return;
    const result = normalizeResults(payload);
    items.value = result.items;
    total.value = result.total;
  } catch (err) {
    if ((err as Error).name === "AbortError" || controller !== local) return;
    error.value = true;
    items.value = [];
    total.value = 0;
  } finally {
    if (controller === local) loading.value = false;
  }
}

function onInput(): void {
  clearTimer();
  const query = keyword.value.trim();
  if (!query) {
    resetResults();
    return;
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = 0;
    void search();
  }, 280);
}

function onSubmit(): void {
  if (activeIndex.value >= 0 && items.value[activeIndex.value]) {
    go(items.value[activeIndex.value].url);
    return;
  }
  clearTimer();
  void search();
}

function go(url: string): void {
  closeDialog();
  window.location.assign(url);
}

function scrollActiveIntoView(): void {
  void nextTick(() => {
    const active = document.querySelector<HTMLElement>(`[data-result-index="${activeIndex.value}"]`);
    active?.scrollIntoView({ block: "nearest" });
  });
}

function openDialog(): void {
  if (open.value) return;
  lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  open.value = true;
  void nextTick(() => {
    inputRef.value?.focus();
    inputRef.value?.select();
  });
}

function closeDialog(): void {
  if (!open.value) return;
  open.value = false;
  clearTimer();
  lastFocused?.focus?.();
  lastFocused = null;
}

function onDocumentClick(event: MouseEvent): void {
  const target = event.target as Element | null;
  if (target?.closest("[data-search-open]")) {
    event.preventDefault();
    openDialog();
  }
}

function onCustomOpen(): void {
  openDialog();
}

function onKeydown(event: KeyboardEvent): void {
  const isCombo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
  if (isCombo) {
    event.preventDefault();
    if (open.value) closeDialog();
    else openDialog();
    return;
  }
  if (!open.value) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeDialog();
  } else if (event.key === "Tab" && dialogRef.value) {
    // 焦点陷阱：Tab 在弹窗首尾循环
    const focusable = dialogRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    const dialog = dialogRef.value;

    if (event.shiftKey) {
      if (active === first || !dialog.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  } else if (event.key === "ArrowDown" && items.value.length > 0) {
    event.preventDefault();
    activeIndex.value = (activeIndex.value + 1) % items.value.length;
    scrollActiveIntoView();
  } else if (event.key === "ArrowUp" && items.value.length > 0) {
    event.preventDefault();
    activeIndex.value = (activeIndex.value - 1 + items.value.length) % items.value.length;
    scrollActiveIntoView();
  } else if (event.key === "Enter" && activeIndex.value >= 0 && items.value[activeIndex.value]) {
    event.preventDefault();
    go(items.value[activeIndex.value].url);
  }
}

watch(open, (value) => {
  if (value && !locked) {
    locked = true;
    lockScroll();
  } else if (!value && locked) {
    locked = false;
    unlockScroll();
  }
});

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("lumina:search-open", onCustomOpen);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("lumina:search-open", onCustomOpen);
  clearTimer();
  controller?.abort();
  if (locked) {
    locked = false;
    unlockScroll();
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[70] bg-zinc-950/50 backdrop-blur-sm"
        aria-hidden="true"
        @click="closeDialog"
      ></div>
    </Transition>

    <Transition name="fade-slide">
      <div
        v-if="open"
        ref="dialogRef"
        class="fixed inset-x-3 top-[8vh] z-[80] mx-auto max-w-2xl overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl sm:inset-x-6 sm:top-[10vh] dark:border-zinc-700/80 dark:bg-zinc-900"
        role="dialog"
        aria-modal="true"
        :aria-label="messages.searchTitle"
      >
        <form
          class="flex items-center gap-3 border-b border-zinc-200/80 px-4 dark:border-zinc-800"
          @submit.prevent="onSubmit"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            class="h-5 w-5 shrink-0 text-zinc-400"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" stroke-linecap="round" />
          </svg>
          <input
            ref="inputRef"
            v-model="keyword"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            class="h-14 min-w-0 flex-1 bg-transparent text-base text-zinc-900 placeholder:text-zinc-400 dark:text-zinc-100"
            :placeholder="messages.searchPlaceholder"
            :aria-label="messages.searchPlaceholder"
            @input="onInput"
          />
          <button type="button" class="kbd shrink-0" @click="closeDialog">Esc</button>
        </form>

        <p class="sr-only" role="status" aria-live="polite">{{ statusText }}</p>

        <div class="max-h-[min(60vh,30rem)] overflow-y-auto overscroll-contain p-2">
          <p
            v-if="loading && items.length === 0"
            class="px-3 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
          >
            {{ messages.searchLoading }}
          </p>

          <p
            v-else-if="error"
            class="px-3 py-8 text-center text-sm text-red-500 dark:text-red-400"
          >
            {{ messages.searchError }}
          </p>

          <template v-else-if="items.length > 0">
            <a
              v-for="(item, index) in items"
              :key="`${item.url}-${index}`"
              :href="item.url"
              :data-result-index="index"
              class="group block rounded-xl px-3 py-2.5 transition"
              :class="index === activeIndex ? 'bg-[var(--accent-soft)]' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'"
              @mouseenter="activeIndex = index"
              @click="closeDialog"
            >
              <div class="flex items-baseline justify-between gap-3">
                <h3
                  class="search-highlight line-clamp-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                  v-html="highlight(item.title)"
                ></h3>
                <time v-if="item.date" class="shrink-0 text-xs text-zinc-400 dark:text-zinc-500">{{ item.date }}</time>
              </div>
              <p
                v-if="item.excerpt"
                class="search-highlight mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400"
                v-html="highlight(item.excerpt)"
              ></p>
              <div v-if="item.categories.length > 0" class="mt-1.5 flex flex-wrap gap-1.5">
                <span
                  v-for="category in item.categories"
                  :key="category"
                  class="chip chip-accent px-2 py-0.5 text-[10px]"
                >
                  {{ category }}
                </span>
              </div>
            </a>
          </template>

          <p
            v-else-if="searched"
            class="px-3 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
          >
            {{ emptyText }}
          </p>

          <div v-else class="flex flex-wrap gap-2 p-2">
            <a
              v-for="link in quickLinks"
              :key="link.href"
              :href="link.href"
              class="chip chip-muted transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              @click="closeDialog"
            >
              {{ link.label }}
            </a>
          </div>
        </div>

        <div
          class="hidden items-center justify-between gap-3 border-t border-zinc-200/80 px-4 py-2.5 text-xs text-zinc-400 sm:flex dark:border-zinc-800 dark:text-zinc-500"
        >
          <span>{{ messages.searchHint }}</span>
          <span v-if="searched && !loading && !error">{{ resultSummary }}</span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
