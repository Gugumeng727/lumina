<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getMessages } from "../config";
import { getCurrentUser } from "../auth";

interface FavoriteEntry {
  name: string;
  title: string;
  plural: string;
  permalink: string;
  savedAt: string;
}

const props = withDefaults(defineProps<{
  name: string;
  title: string;
  plural: string;
  permalink: string;
  initialUpvote?: number;
  showLike?: boolean;
  showFavorite?: boolean;
}>(), {
  initialUpvote: 0,
  showLike: true,
  showFavorite: true,
});

const LIKES_KEY = "lumina-liked";
const FAVORITES_KEY = "lumina-favorites";
const messages = getMessages();
const contentKey = computed(() => `${props.plural}:${props.name}`);

function readLikes(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(LIKES_KEY) || "[]");
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function readFavorites(): Record<string, FavoriteEntry> {
  try {
    const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 浏览器禁用存储时仍保留当前页面的交互状态。
  }
}

const liked = ref(readLikes().includes(contentKey.value));
const favorited = ref(Boolean(readFavorites()[contentKey.value]));
const upvotes = ref(props.initialUpvote);
const submitting = ref(false);
const errorMessage = ref("");
const loginPromptOpen = ref(false);
const dialogRef = ref<HTMLElement | null>(null);
const favoriteButtonRef = ref<HTMLButtonElement | null>(null);
let lastFocused: HTMLElement | null = null;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function closeLoginPrompt(): void {
  loginPromptOpen.value = false;
}

watch(loginPromptOpen, (open) => {
  if (open) {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : favoriteButtonRef.value;
    void nextTick(() => {
      dialogRef.value?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    });
  } else if (lastFocused) {
    // 关闭后把焦点还给触发按钮，键盘用户不会丢失位置
    if (lastFocused.isConnected) lastFocused.focus();
    lastFocused = null;
  }
});

function onKeydown(event: KeyboardEvent): void {
  if (!loginPromptOpen.value) return;

  if (event.key === "Escape") {
    closeLoginPrompt();
    return;
  }
  if (event.key !== "Tab" || !dialogRef.value) return;

  // 焦点陷阱：Tab 在弹窗首尾循环
  const focusable = dialogRef.value.querySelectorAll<HTMLElement>(FOCUSABLE);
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
}

onMounted(() => {
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
});

async function like(): Promise<void> {
  if (liked.value || submitting.value) return;
  submitting.value = true;
  errorMessage.value = "";
  try {
    const response = await fetch("/apis/api.halo.run/v1alpha1/trackers/upvote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: "content.halo.run",
        plural: props.plural,
        name: props.name,
      }),
    });
    if (!response.ok) throw new Error(`Upvote failed: ${response.status}`);

    liked.value = true;
    upvotes.value += 1;
    writeStorage(LIKES_KEY, [...new Set([...readLikes(), contentKey.value])]);
  } catch {
    errorMessage.value = messages.actionLikeError;
  } finally {
    submitting.value = false;
  }
}

async function toggleFavorite(): Promise<void> {
  // 收藏前校验登录态，未登录时提示登录
  if (!favorited.value) {
    const user = await getCurrentUser();
    if (!user) {
      loginPromptOpen.value = true;
      return;
    }
  }
  const favorites = readFavorites();
  if (favorited.value) {
    delete favorites[contentKey.value];
  } else {
    favorites[contentKey.value] = {
      name: props.name,
      title: props.title,
      plural: props.plural,
      permalink: props.permalink,
      savedAt: new Date().toISOString(),
    };
  }
  favorited.value = !favorited.value;
  writeStorage(FAVORITES_KEY, favorites);
}
</script>

<template>
  <div v-if="showLike || showFavorite" class="mt-6 flex flex-col items-center gap-3">
    <div class="flex flex-wrap items-center justify-center gap-3">
      <button
        v-if="showLike"
        type="button"
        class="content-action"
        :class="{ 'is-active': liked }"
        :disabled="liked || submitting"
        :aria-pressed="liked"
        @click="like"
      >
        <svg viewBox="0 0 24 24" :fill="liked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
          <path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>{{ submitting ? messages.actionLiking : (liked ? messages.actionLiked : messages.actionLike) }}</span>
        <span class="content-action-count">{{ upvotes }}</span>
      </button>

      <button
        v-if="showFavorite"
        ref="favoriteButtonRef"
        type="button"
        class="content-action"
        :class="{ 'is-active': favorited }"
        :aria-pressed="favorited"
        @click="toggleFavorite"
      >
        <svg viewBox="0 0 24 24" :fill="favorited ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
          <path d="M6 3.5h12v17l-6-4-6 4z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>{{ favorited ? messages.actionFavorited : messages.actionFavorite }}</span>
      </button>
    </div>
    <p v-if="errorMessage" class="text-xs text-red-500 dark:text-red-400" role="alert">{{ errorMessage }}</p>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="loginPromptOpen"
          ref="dialogRef"
          tabindex="-1"
          class="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          :aria-label="messages.actionFavoriteLoginTitle"
          @click.self="closeLoginPrompt"
        >
          <div class="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div class="flex items-start gap-3.5">
              <span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5">
                  <path d="M6 3.5h12v17l-6-4-6 4z" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <div class="min-w-0">
                <h2 class="text-base font-bold text-zinc-900 dark:text-zinc-50">{{ messages.actionFavoriteLoginTitle }}</h2>
                <p class="mt-1.5 text-sm leading-6 text-zinc-500 dark:text-zinc-400">{{ messages.actionFavoriteLoginMessage }}</p>
              </div>
            </div>
            <div class="mt-5 flex justify-end gap-2">
              <button type="button" class="btn btn-ghost" @click="closeLoginPrompt">{{ messages.actionCancel }}</button>
              <a href="/login" class="btn btn-primary">{{ messages.actionFavoriteLoginConfirm }}</a>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
