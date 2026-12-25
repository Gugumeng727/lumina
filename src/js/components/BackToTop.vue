<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { getMessages } from "../config";

const messages = getMessages();
const visible = ref(false);
let frame = 0;

function update(): void {
  frame = 0;
  visible.value = window.scrollY > 480;
}

function onScroll(): void {
  if (frame) return;
  frame = window.requestAnimationFrame(update);
}

function toTop(): void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

onMounted(() => {
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  if (frame) window.cancelAnimationFrame(frame);
});
</script>

<template>
  <Transition name="back-top">
    <button
      v-if="visible"
      type="button"
      class="fixed bottom-5 right-5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-600 shadow-lg backdrop-blur transition hover:border-[var(--accent-border)] hover:text-[var(--accent)] sm:bottom-8 sm:right-8 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:text-white"
      :aria-label="messages.backToTop"
      :title="messages.backToTop"
      @click="toTop"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-5 w-5" aria-hidden="true">
        <path d="M12 19V5m-6 6 6-6 6 6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </Transition>
</template>
