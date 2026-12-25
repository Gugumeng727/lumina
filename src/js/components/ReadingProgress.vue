<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const progress = ref(0);
const percent = computed(() => Math.round(progress.value));
let frame = 0;

function update(): void {
  frame = 0;
  const content = document.querySelector<HTMLElement>("[data-article-content]");
  if (!content) return;

  const headerOffset = 64;
  const rect = content.getBoundingClientRect();
  const start = rect.top + window.scrollY - headerOffset;
  const distance = content.offsetHeight - (window.innerHeight - headerOffset);

  if (distance <= 0) {
    progress.value = window.scrollY > start ? 100 : 0;
    return;
  }

  const value = ((window.scrollY - start) / distance) * 100;
  progress.value = Math.min(100, Math.max(0, value));
}

function onScroll(): void {
  if (frame) return;
  frame = window.requestAnimationFrame(update);
}

onMounted(() => {
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onScroll);
  if (frame) window.cancelAnimationFrame(frame);
});
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-16 z-30" aria-hidden="true">
    <!-- 彩虹渐变进度条 -->
    <div
      class="h-1.5 bg-[linear-gradient(90deg,#f43f5e,#f97316,#facc15,#22c55e,#38bdf8,#a855f7)] shadow-[0_1px_4px_rgb(0_0_0/0.18)] transition-[width] duration-150 ease-out"
      :style="{ width: `${progress}%` }"
    ></div>
    <!-- 实时百分比 -->
    <div class="mt-1 flex justify-end pr-3 sm:pr-4">
      <span
        class="rounded-full border border-zinc-200/80 bg-white/90 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-600 shadow-sm backdrop-blur dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:text-zinc-300"
      >{{ percent }}%</span>
    </div>
  </div>
</template>
