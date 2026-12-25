<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { getMessages } from "../config";

type ThemeMode = "auto" | "light" | "dark";

const STORAGE_KEY = "lumina-theme";
const MODES: ThemeMode[] = ["auto", "light", "dark"];
const root = document.documentElement;
const media = window.matchMedia("(prefers-color-scheme: dark)");
const messages = getMessages();

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "auto" || value === "light" || value === "dark";
}

function readSaved(): ThemeMode | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isThemeMode(saved) ? saved : null;
  } catch {
    return null;
  }
}

const defaultMode: ThemeMode = isThemeMode(root.dataset.defaultScheme) ? root.dataset.defaultScheme : "auto";
const mode = ref<ThemeMode>(readSaved() ?? defaultMode);

function apply(next: ThemeMode): void {
  mode.value = next;
  const dark = next === "dark" || (next === "auto" && media.matches);
  root.dataset.themeMode = next;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.colorScheme = next;
  root.classList.toggle("dark", dark);
  root.classList.remove("color-scheme-auto", "color-scheme-light", "color-scheme-dark");
  root.classList.add(`color-scheme-${next}`);
}

function cycle(): void {
  const next = MODES[(MODES.indexOf(mode.value) + 1) % MODES.length];
  apply(next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // 忽略隐私模式下的存储异常
  }
}

function onSystemChange(): void {
  if (mode.value === "auto") apply("auto");
}

const currentLabel = computed(() => {
  switch (mode.value) {
    case "light":
      return messages.themeLight;
    case "dark":
      return messages.themeDark;
    default:
      return messages.themeAuto;
  }
});

const label = computed(() => `${messages.themeToggle}: ${currentLabel.value}`);

onMounted(() => {
  apply(mode.value);
  media.addEventListener("change", onSystemChange);
});

onBeforeUnmount(() => {
  media.removeEventListener("change", onSystemChange);
});
</script>

<template>
  <button type="button" class="icon-btn" :aria-label="label" :title="label" @click="cycle">
    <svg v-if="mode === 'light'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" stroke-linecap="round" />
    </svg>
    <svg v-else-if="mode === 'dark'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke-linejoin="round" />
    </svg>
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" stroke-linecap="round" />
    </svg>
  </button>
</template>
