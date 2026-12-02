<script setup lang="ts" generic="T extends { id: string }">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ items: T[]; minColumn?: number; gap?: number }>(), { minColumn: 248, gap: 16 })

const container = ref<HTMLElement>()
const width = ref(0)
const heights = reactive(new Map<string, number>())
const settled = reactive(new Set<string>())
let itemObserver: ResizeObserver | undefined
let widthObserver: ResizeObserver | undefined

const columns = computed(() => Math.max(1, Math.floor((width.value + props.gap) / (props.minColumn + props.gap))))
const columnWidth = computed(() => (width.value - props.gap * (columns.value - 1)) / columns.value)

/** Each card goes under the shortest column, so reading order stays natural and columns stay level. */
const layout = computed(() => {
  const tops = Array.from({ length: columns.value }, () => 0)
  const positions = new Map<string, { x: number; y: number }>()
  if (width.value > 0) {
    for (const item of props.items) {
      const height = heights.get(item.id)
      if (height === undefined) continue
      let column = 0
      for (let c = 1; c < tops.length; c++) if (tops[c]! < tops[column]! - 0.5) column = c
      positions.set(item.id, { x: column * (columnWidth.value + props.gap), y: tops[column]! })
      tops[column]! += height + props.gap
    }
  }
  return { positions, height: Math.max(0, Math.max(...tops) - props.gap) }
})

function bind(id: string, element: unknown) {
  const el = element as HTMLElement | null
  if (el) {
    itemObserver?.observe(el)
    heights.set(id, el.offsetHeight)
  } else {
    heights.delete(id)
    settled.delete(id)
  }
}

function styleFor(id: string) {
  const position = layout.value.positions.get(id)
  const base = { position: 'absolute' as const, top: '0', left: '0', width: `${columnWidth.value}px` }
  if (!position) return { ...base, opacity: 0, pointerEvents: 'none' as const }
  return {
    ...base,
    transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
    transition: settled.has(id) ? 'transform 520ms var(--ease-standard), width 320ms var(--ease-standard)' : 'none',
  }
}

// The first placement is instant; every move after that glides.
watch(
  () => layout.value.positions,
  (positions) => requestAnimationFrame(() => positions.forEach((_, id) => settled.add(id))),
  { flush: 'post' },
)

onMounted(() => {
  itemObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const id = (entry.target as HTMLElement).dataset.id
      if (id) heights.set(id, (entry.target as HTMLElement).offsetHeight)
    }
  })
  widthObserver = new ResizeObserver(([entry]) => entry && (width.value = entry.contentRect.width))
  if (container.value) {
    width.value = container.value.clientWidth
    widthObserver.observe(container.value)
  }
})
onBeforeUnmount(() => {
  itemObserver?.disconnect()
  widthObserver?.disconnect()
})
</script>

<template>
  <div ref="container" class="relative w-full transition-[height] duration-500 ease-(--ease-standard)" :style="{ height: `${layout.height}px` }">
    <TransitionGroup name="masonry">
      <div v-for="item in items" :key="item.id" :ref="(el) => bind(item.id, el)" :data-id="item.id" :style="styleFor(item.id)">
        <div class="masonry-inner"><slot :item="item" /></div>
      </div>
    </TransitionGroup>
  </div>
</template>
