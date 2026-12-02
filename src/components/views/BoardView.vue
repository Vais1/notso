<script setup lang="ts">
import { computed } from 'vue'
import { NOTE_COLORS, type NoteSummary } from '@shared/note'
import NoteCard from '@/components/notes/NoteCard.vue'
import { COLOR_LABELS, type NoteViewEmits } from './types'

const props = defineProps<{ pinned: NoteSummary[]; others: NoteSummary[] }>()
const emit = defineEmits<NoteViewEmits>()

const columns = computed(() => {
  const all = [...props.pinned, ...props.others]
  return NOTE_COLORS.map((color) => ({ color, notes: all.filter((n) => n.color === color) })).filter((c) => c.notes.length)
})
</script>

<template>
  <div class="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6">
    <section v-for="column in columns" :key="column.color" :data-note-color="column.color" class="w-[17rem] shrink-0 snap-start" :aria-label="`${COLOR_LABELS[column.color]} notes`">
      <h2 class="mb-3 flex items-center gap-2 px-1 text-[0.8125rem] font-medium text-muted-foreground">
        <span class="note-swatch size-3 rounded-full" :class="column.color === 'default' && '!border-input !bg-card'"></span>{{ COLOR_LABELS[column.color] }}
        <span class="tabular-nums opacity-70">{{ column.notes.length }}</span>
      </h2>
      <TransitionGroup name="bento" tag="div" class="flex flex-col gap-3">
        <NoteCard v-for="note in column.notes" :key="note.id" :note="note" @open="emit('open', note, $event)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
      </TransitionGroup>
    </section>
  </div>
</template>
