<script setup lang="ts">
import { computed } from 'vue'
import { IconClockFilled, IconPinFilled } from '@tabler/icons-vue'
import type { NoteColor, NoteSummary } from '@shared/note'
import { useLayout } from '@/composables/useLayout'
import { formatFull, formatUpdated } from '@/lib/date'
import { cn } from '@/lib/utils'
import HighlightedText from './HighlightedText.vue'
import NoteIcon from './NoteIcon.vue'
import NoteMenu from './NoteMenu.vue'

const props = withDefaults(defineProps<{ note: NoteSummary; selected?: boolean; size?: 'sm' | 'wide' | 'tall' | 'large'; fill?: boolean }>(), { size: 'sm', selected: false, fill: false })
const emit = defineEmits<{ open: [element: HTMLElement]; pin: [pinned: boolean]; color: [color: NoteColor]; duplicate: []; delete: [] }>()

const { morphing } = useLayout()
const title = computed(() => props.note.title || 'Untitled')
const clamp = computed(() => ({ sm: 'line-clamp-3', wide: 'line-clamp-3', tall: 'line-clamp-[8]', large: 'line-clamp-[9]' })[props.size])

function onOpen(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  emit('open', (event.currentTarget as HTMLElement).closest('article') as HTMLElement)
}
</script>

<template>
  <article
    :data-note-id="note.id"
    :data-note-color="note.color"
    :style="morphing ? { viewTransitionName: `n-${note.id}` } : undefined"
    class="relative flex min-h-[9.5rem] flex-col rounded-2xl bg-(--note-bg) p-4 pb-2 transition-[box-shadow] duration-300"
    :class="cn(fill && 'h-full', note.color === 'default' && 'shadow-resting', selected && 'note-selected')"
  >
    <div class="flex min-h-5 items-center justify-between text-foreground/70">
      <NoteIcon :icon="note.icon" class="size-5" />
      <IconPinFilled v-if="note.isPinned" class="ml-auto size-4" aria-label="Pinned" role="img" />
    </div>
    <h3 class="mt-2 font-display leading-snug font-medium tracking-[-0.015em] [overflow-wrap:anywhere]" :class="size === 'large' ? 'text-[1.375rem]' : 'text-[1.0625rem]'">
      <a
        :href="`/notes/${note.id}`"
        class="line-clamp-2 rounded-md outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
        :class="note.title ? '' : 'text-muted-foreground'"
        @click="onOpen"
      >
        <HighlightedText :text="title" />
      </a>
    </h3>
    <p v-if="note.preview" class="mt-1.5 text-[0.9rem] leading-relaxed text-foreground/75 [overflow-wrap:anywhere]" :class="clamp"><HighlightedText :text="note.preview" /></p>
    <footer class="mt-auto flex min-h-8 items-center justify-between pt-2">
      <time class="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums" :datetime="new Date(note.updatedAt).toISOString()" :title="formatFull(note.updatedAt)">
        <IconClockFilled class="size-3.5" aria-hidden="true" />{{ formatUpdated(note.updatedAt) }}
      </time>
      <NoteMenu class="-mr-1.5" :note="note" @pin="emit('pin', $event)" @color="emit('color', $event)" @duplicate="emit('duplicate')" @delete="emit('delete')" />
    </footer>
  </article>
</template>
