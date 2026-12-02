<script setup lang="ts">
import { IconPinFilled } from '@tabler/icons-vue'
import type { NoteColor, NoteSummary } from '@shared/note'
import { useLayout } from '@/composables/useLayout'
import { formatFull, formatUpdated } from '@/lib/date'
import { cn } from '@/lib/utils'
import HighlightedText from './HighlightedText.vue'
import NoteIcon from './NoteIcon.vue'
import NoteMenu from './NoteMenu.vue'

const props = defineProps<{ note: NoteSummary; selected?: boolean }>()
const { morphing } = useLayout()
const emit = defineEmits<{ open: [element: HTMLElement]; pin: [pinned: boolean]; color: [color: NoteColor]; duplicate: []; delete: [] }>()

function onOpen(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  emit('open', (event.currentTarget as HTMLElement).closest('article') as HTMLElement)
}
</script>

<template>
  <article
    :data-note-id="props.note.id"
    :data-note-color="props.note.color"
    :style="morphing ? { viewTransitionName: `n-${props.note.id}` } : undefined"
    class="relative flex items-center gap-3 rounded-xl bg-(--note-bg) px-4 py-3 transition-[box-shadow] duration-300"
    :class="cn(props.note.color === 'default' && 'shadow-resting', selected && 'note-selected')"
  >
    <NoteIcon :icon="props.note.icon" fallback class="size-5 shrink-0 text-foreground/60" />
    <div class="min-w-0 flex-1">
      <h3 class="truncate font-display text-[1rem] leading-tight font-medium tracking-[-0.01em]">
        <a :href="`/notes/${props.note.id}`" class="rounded-md outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring" :class="props.note.title ? '' : 'text-muted-foreground'" @click="onOpen">
          <HighlightedText :text="props.note.title || 'Untitled'" />
        </a>
      </h3>
      <p v-if="props.note.preview" class="mt-0.5 truncate text-[0.875rem] text-foreground/75"><HighlightedText :text="props.note.preview" /></p>
    </div>
    <IconPinFilled v-if="props.note.isPinned" class="size-4 shrink-0 text-foreground/60" aria-label="Pinned" role="img" />
    <time class="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:block" :datetime="new Date(props.note.updatedAt).toISOString()" :title="formatFull(props.note.updatedAt)">{{ formatUpdated(props.note.updatedAt) }}</time>
    <NoteMenu class="-mr-1.5" :note="props.note" @pin="emit('pin', $event)" @color="emit('color', $event)" @duplicate="emit('duplicate')" @delete="emit('delete')" />
  </article>
</template>
