<script setup lang="ts">
import { ref } from 'vue'
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import type { Note, NoteSummary } from '@shared/note'
import { cn } from '@/lib/utils'
import NotePanel from './NotePanel.vue'

defineProps<{ id: string; summary?: NoteSummary }>()
const emit = defineEmits<{ close: []; saved: [note: Note]; removed: [id: string] }>()

const panel = ref<InstanceType<typeof NotePanel>>()
const expanded = ref(false)

async function requestClose() {
  if (await panel.value?.finish()) emit('close')
}
</script>

<template>
  <DialogRoot :open="true" @update:open="(o) => !o && requestClose()">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogContent
        class="note-sheet fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-(--note-bg) shadow-floating outline-none transition-[width,height,border-radius] duration-500 ease-(--ease-standard) sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2"
        :class="cn(expanded ? 'sm:h-dvh sm:w-dvw sm:rounded-none' : 'sm:h-[min(46rem,calc(100dvh-3rem))] sm:w-[min(56rem,calc(100vw-3rem))] sm:rounded-3xl')"
        :data-note-color="summary?.color ?? 'default'"
        @open-auto-focus.prevent
      >
        <DialogTitle class="sr-only">{{ summary?.title || 'Note' }}</DialogTitle>
        <DialogDescription class="sr-only">Edit this note. Changes save automatically.</DialogDescription>
        <NotePanel :id="id" ref="panel" mode="sheet" :summary="summary" :expanded="expanded" @close="emit('close')" @saved="(n) => emit('saved', n)" @removed="(i) => emit('removed', i)" @toggle-expand="expanded = !expanded" />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
