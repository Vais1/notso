<script setup lang="ts">
import { computed } from 'vue'
import type { NoteSummary } from '@shared/note'
import NoteCard from '@/components/notes/NoteCard.vue'
import type { NoteViewEmits } from './types'

const props = defineProps<{ pinned: NoteSummary[]; others: NoteSummary[] }>()
const emit = defineEmits<NoteViewEmits>()

type Size = 'sm' | 'wide' | 'tall' | 'large'
/** Pinned notes get the big tiles, long notes get tall ones, and every fourth is wide, so the grid has rhythm. */
const tiles = computed(() => [
  ...props.pinned.map((note, i) => ({ note, size: (note.preview.length > 150 ? 'large' : i % 3 === 0 ? 'wide' : 'sm') as Size })),
  ...props.others.map((note, i) => ({ note, size: (note.preview.length > 150 ? 'tall' : i % 5 === 3 ? 'wide' : 'sm') as Size })),
])
const span: Record<Size, string> = { sm: '', wide: 'sm:col-span-2', tall: 'row-span-2', large: 'sm:col-span-2 row-span-2' }
</script>

<template>
  <TransitionGroup name="bento" tag="div" class="grid [grid-auto-flow:dense] [grid-auto-rows:11.5rem] gap-4 [grid-template-columns:repeat(auto-fill,minmax(14rem,1fr))]">
    <div v-for="tile in tiles" :key="tile.note.id" :class="span[tile.size]">
      <NoteCard fill :size="tile.size" :note="tile.note" @open="emit('open', tile.note, $event)" @pin="emit('pin', tile.note, $event)" @color="emit('color', tile.note, $event)" @duplicate="emit('duplicate', tile.note)" @delete="emit('delete', tile.note)" />
    </div>
  </TransitionGroup>
</template>
