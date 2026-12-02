<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { computePosition, flip, offset, shift } from '@floating-ui/dom'
import type { SlashState } from '@/lib/editor/slash'

const props = defineProps<{ state: SlashState }>()
const menu = ref<HTMLElement>()
const at = ref({ x: 0, y: 0 })

watch(
  () => [props.state.open, props.state.rect, props.state.items.length],
  async () => {
    if (!props.state.open) return
    await nextTick()
    const rect = props.state.rect?.()
    if (!rect || !menu.value) return
    const { x, y } = await computePosition({ getBoundingClientRect: () => rect }, menu.value, {
      strategy: 'absolute',
      placement: 'bottom-start',
      middleware: [offset(6), flip(), shift({ padding: 8 })],
    })
    at.value = { x, y }
  },
  { flush: 'post', deep: true },
)

watch(
  () => props.state.index,
  () => void nextTick(() => menu.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })),
)
</script>

<template>
  <div
    v-if="state.open"
    ref="menu"
    role="listbox"
    aria-label="Insert a block"
    class="absolute top-0 left-0 z-30 max-h-72 w-64 overflow-y-auto rounded-xl bg-popover p-1.5 shadow-floating animate-in fade-in-0 zoom-in-95"
    :style="{ transform: `translate(${at.x}px, ${at.y}px)` }"
    @mousedown.prevent
  >
    <button
      v-for="(item, i) in state.items"
      :key="item.id"
      type="button"
      role="option"
      :aria-selected="i === state.index"
      class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none"
      :class="i === state.index ? 'bg-accent' : ''"
      @mousemove="state.setIndex(i)"
      @click="state.choose(item)"
    >
      <component :is="item.icon" class="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
      <span class="min-w-0 flex-1">
        <span class="block text-[0.875rem] leading-tight font-medium">{{ item.title }}</span>
        <span class="block truncate text-xs text-muted-foreground">{{ item.hint }}</span>
      </span>
    </button>
  </div>
</template>
