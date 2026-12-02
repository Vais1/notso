<script setup lang="ts">
import { IconPinFilled } from '@tabler/icons-vue'
import type { NoteSummary } from '@shared/note'
import MasonryGrid from '@/components/notes/MasonryGrid.vue'
import NoteCard from '@/components/notes/NoteCard.vue'
import type { NoteViewEmits } from './types'

defineProps<{ pinned: NoteSummary[]; others: NoteSummary[] }>()
const emit = defineEmits<NoteViewEmits>()
</script>

<template>
  <div class="flex flex-col gap-10">
    <section v-if="pinned.length" aria-labelledby="pinned-heading">
      <h2 id="pinned-heading" class="mb-3 flex items-center gap-1.5 px-1 text-[0.8125rem] font-medium text-muted-foreground"><IconPinFilled class="size-3.5" aria-hidden="true" />Pinned</h2>
      <MasonryGrid :items="pinned">
        <template #default="{ item }">
          <NoteCard :note="item" @open="emit('open', item, $event)" @pin="emit('pin', item, $event)" @color="emit('color', item, $event)" @duplicate="emit('duplicate', item)" @delete="emit('delete', item)" />
        </template>
      </MasonryGrid>
    </section>
    <section v-if="others.length" aria-labelledby="others-heading">
      <h2 id="others-heading" class="mb-3 px-1 text-[0.8125rem] font-medium text-muted-foreground" :class="{ 'sr-only': !pinned.length }">All notes</h2>
      <MasonryGrid :items="others">
        <template #default="{ item }">
          <NoteCard :note="item" @open="emit('open', item, $event)" @pin="emit('pin', item, $event)" @color="emit('color', item, $event)" @duplicate="emit('duplicate', item)" @delete="emit('delete', item)" />
        </template>
      </MasonryGrid>
    </section>
  </div>
</template>
