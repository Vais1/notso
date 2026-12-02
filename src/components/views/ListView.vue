<script setup lang="ts">
import type { NoteSummary } from '@shared/note'
import NoteRow from '@/components/notes/NoteRow.vue'
import type { NoteViewEmits } from './types'

defineProps<{ pinned: NoteSummary[]; others: NoteSummary[]; selectedId?: string }>()
const emit = defineEmits<NoteViewEmits>()
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <TransitionGroup name="bento" tag="div" class="flex flex-col gap-2">
      <NoteRow v-for="note in [...pinned, ...others]" :key="note.id" :note="note" :selected="note.id === selectedId" @open="emit('open', note, $event)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
    </TransitionGroup>
  </div>
</template>
