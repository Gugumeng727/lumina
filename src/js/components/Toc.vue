<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { getMessages } from "../config";
import { collectToc, computeActiveHeading, type TocItem } from "../toc";

const props = defineProps<{ variant?: "desktop" | "mobile" }>();

const messages = getMessages();
const items = ref<TocItem[]>([]);
const activeId = ref("");

let headings: HTMLElement[] = [];
let frame = 0;

function updateActive(): void {
  frame = 0;
  activeId.value = computeActiveHeading(headings, 96);
}

function onScroll(): void {
  if (frame) return;
  frame = window.requestAnimationFrame(updateActive);
}

onMounted(() => {
  const toc = collectToc();
  headings = toc.headings;
  items.value = toc.items;
  if (headings.length === 0) return;

  updateActive();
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
  <section v-if="props.variant !== 'mobile'" class="widget">
    <h2 class="widget-title">{{ messages.toc }}</h2>
    <nav v-if="items.length > 0" :aria-label="messages.toc">
      <ul class="space-y-0.5 border-l border-zinc-200 dark:border-zinc-800">
        <li v-for="item in items" :key="item.id">
          <a
            :href="`#${item.id}`"
            :aria-current="activeId === item.id ? 'location' : undefined"
            class="-ml-px block border-l-2 py-1.5 pl-3 text-sm leading-snug transition-colors"
            :class="
              activeId === item.id
                ? 'border-[var(--accent)] font-medium text-[var(--accent)]'
                : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            "
          >
            {{ item.text }}
          </a>
          <ul v-if="item.children.length > 0" class="space-y-0.5">
            <li v-for="child in item.children" :key="child.id">
              <a
                :href="`#${child.id}`"
                :aria-current="activeId === child.id ? 'location' : undefined"
                class="-ml-px block border-l-2 py-1.5 pl-6 text-[13px] leading-snug transition-colors"
                :class="
                  activeId === child.id
                    ? 'border-[var(--accent)] font-medium text-[var(--accent)]'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                "
              >
                {{ child.text }}
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
    <p v-else class="text-sm leading-6 text-zinc-400 dark:text-zinc-500">{{ messages.tocEmpty }}</p>
  </section>

  <details v-else-if="items.length > 0 && props.variant === 'mobile'" class="widget group">
    <summary
      class="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden"
    >
      <span class="widget-title mb-0">{{ messages.toc }}</span>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        class="h-4 w-4 text-zinc-400 transition group-open:rotate-180"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </summary>
    <nav :aria-label="messages.toc" class="mt-4 max-h-[50vh] overflow-y-auto">
      <ul class="space-y-0.5 border-l border-zinc-200 dark:border-zinc-800">
        <li v-for="item in items" :key="item.id">
          <a
            :href="`#${item.id}`"
            :aria-current="activeId === item.id ? 'location' : undefined"
            class="-ml-px block border-l-2 py-1.5 pl-3 text-sm leading-snug transition-colors"
            :class="
              activeId === item.id
                ? 'border-[var(--accent)] font-medium text-[var(--accent)]'
                : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            "
          >
            {{ item.text }}
          </a>
          <ul v-if="item.children.length > 0" class="space-y-0.5">
            <li v-for="child in item.children" :key="child.id">
              <a
                :href="`#${child.id}`"
                :aria-current="activeId === child.id ? 'location' : undefined"
                class="-ml-px block border-l-2 py-1.5 pl-6 text-[13px] leading-snug transition-colors"
                :class="
                  activeId === child.id
                    ? 'border-[var(--accent)] font-medium text-[var(--accent)]'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                "
              >
                {{ child.text }}
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
  </details>
</template>
