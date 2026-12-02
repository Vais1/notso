<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { IconAlertTriangleFilled, IconArrowsMaximize, IconArrowsMinimize, IconCheckFilled, IconPin, IconPinFilled, IconRefresh, IconTrashFilled } from '@tabler/icons-vue'
import { EMPTY_DOC } from '@shared/doc'
import type { Note, NoteSummary } from '@shared/note'
import NoteColorPicker from '@/components/editor/NoteColorPicker.vue'
import NoteSurface from '@/components/editor/NoteSurface.vue'
import SaveStatus from '@/components/editor/SaveStatus.vue'
import ConfirmDeleteDialog from '@/components/notes/ConfirmDeleteDialog.vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import IconAction from '@/components/ui/IconAction.vue'
import { useNoteSession, type NoteSession } from '@/composables/useNoteSession'
import { useToast } from '@/composables/useToast'
import { ApiClientError, notesApi } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import NoteIconPicker from './NoteIconPicker.vue'

const props = withDefaults(defineProps<{ id?: string; summary?: NoteSummary; mode: 'sheet' | 'pane'; expanded?: boolean }>(), { id: undefined, summary: undefined, expanded: false })
const emit = defineEmits<{ close: []; saved: [note: Note]; removed: [id: string]; toggleExpand: [] }>()
const toast = useToast()

type Phase = 'loading' | 'ready' | 'missing' | 'error'
const phase = ref<Phase>(props.id ? 'loading' : 'ready')
const loadError = ref('')
const note = shallowRef<Note>()
const session = shallowRef<NoteSession>()
const surface = ref<InstanceType<typeof NoteSurface>>()
const confirmOpen = ref(false)
const deleting = ref(false)

const startsEmpty = computed(() => !props.id || (!!note.value && !note.value.title && note.value.contentText === ''))
const snapshot = computed(() => session.value?.snapshot.value ?? { status: 'saved' as const, message: '', conflict: null, savedAt: null })
const color = computed(() => session.value?.color.value ?? props.summary?.color ?? 'default')

const open = (n?: Note) => {
  session.value?.dispose()
  session.value = useNoteSession({ note: n, onSaved: (saved) => emit('saved', saved), onRemoved: (id) => emit('removed', id) })
}

async function load() {
  if (!props.id) return open()
  phase.value = 'loading'
  try {
    const loaded = await notesApi.get(props.id)
    note.value = loaded
    open(loaded)
    phase.value = 'ready'
  } catch (error) {
    if (error instanceof ApiClientError && error.code === 'NOT_FOUND') phase.value = 'missing'
    else {
      loadError.value = error instanceof ApiClientError ? error.message : 'Could not load this note.'
      phase.value = 'error'
    }
  }
}

/** Saves everything and resolves false when the user chose to stay because a save failed. */
async function finish(): Promise<boolean> {
  const current = session.value
  if (!current) return true
  const result = await current.finish()
  return !(result === 'failed' && !window.confirm('Your latest changes haven’t been saved. Leave anyway?'))
}

async function requestClose() {
  if (await finish()) emit('close')
}

function loadLatest() {
  const latest = snapshot.value.conflict
  if (!latest || !session.value) return
  surface.value?.replace({ title: latest.title, content: latest.content })
  session.value.adoptServer(latest)
}

async function confirmDelete() {
  const id = session.value?.id.value
  if (!id) return
  deleting.value = true
  try {
    await notesApi.remove(id)
  } catch (error) {
    if (!(error instanceof ApiClientError && error.code === 'NOT_FOUND')) {
      deleting.value = false
      toast.error(error instanceof ApiClientError ? error.message : 'Could not delete the note.')
      return
    }
  }
  session.value?.dispose()
  confirmOpen.value = false
  deleting.value = false
  toast.success('Note deleted')
  emit('removed', id)
  emit('close')
}

const guardUnload = (event: BeforeUnloadEvent) => {
  if (session.value && session.value.snapshot.value.status !== 'saved') event.preventDefault()
}
const flushWhenHidden = () => document.visibilityState === 'hidden' && void session.value?.flush()
const retryOnline = () => void session.value?.retry()

onMounted(() => {
  void load()
  window.addEventListener('beforeunload', guardUnload)
  window.addEventListener('online', retryOnline)
  document.addEventListener('visibilitychange', flushWhenHidden)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', guardUnload)
  window.removeEventListener('online', retryOnline)
  document.removeEventListener('visibilitychange', flushWhenHidden)
  const current = session.value
  if (current) void current.flush().finally(() => current.dispose())
})

defineExpose({ finish, sessionId: () => session.value?.id.value })
</script>

<template>
  <div :data-note-color="color" class="flex min-h-0 flex-1 flex-col bg-(--note-bg) transition-colors duration-500">
    <header class="flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1 pl-4">
      <div class="flex min-w-0 items-center gap-1">
        <slot name="lead" />
        <NoteIconPicker v-if="phase === 'ready' && session" :model-value="session.icon.value" @update:model-value="session.setIcon" />
        <SaveStatus v-if="phase === 'ready'" :status="snapshot.status" :message="snapshot.message" @retry="session?.retry()" />
        <span v-else-if="phase === 'loading'" class="px-2 text-[0.8125rem] text-muted-foreground">Opening…</span>
      </div>
      <div v-if="phase === 'ready' && session" class="flex items-center gap-0.5">
        <NoteColorPicker :model-value="session.color.value" @update:model-value="session.setColor" />
        <ActionTooltip :label="session.isPinned.value ? 'Unpin note' : 'Pin note'">
          <Button variant="ghost" size="icon-sm" :aria-label="session.isPinned.value ? 'Unpin note' : 'Pin note'" :aria-pressed="session.isPinned.value" :class="session.isPinned.value && 'bg-accent text-foreground'" @click="session.togglePin()">
            <IconPinFilled v-if="session.isPinned.value" aria-hidden="true" />
            <IconPin v-else aria-hidden="true" />
          </Button>
        </ActionTooltip>
        <IconAction v-if="session.id.value" label="Delete note" tone="danger" @click="confirmOpen = true"><IconTrashFilled aria-hidden="true" /></IconAction>
        <IconAction :label="expanded ? 'Exit full screen' : 'Full screen'" :pressed="expanded" @click="emit('toggleExpand')">
          <IconArrowsMinimize v-if="expanded" aria-hidden="true" />
          <IconArrowsMaximize v-else aria-hidden="true" />
        </IconAction>
        <Button v-if="mode === 'sheet'" size="sm" class="ml-1.5" @click="requestClose"><IconCheckFilled aria-hidden="true" />Done</Button>
      </div>
      <Button v-else-if="phase !== 'loading' && mode === 'sheet'" size="sm" variant="outline" @click="emit('close')">Close</Button>
    </header>

    <div v-if="phase === 'loading'" class="flex-1 animate-pulse px-7 pt-6" role="status" aria-label="Loading note">
      <div class="h-10 w-2/3 rounded-lg bg-foreground/5"></div>
      <div class="mt-8 h-4 w-full rounded-md bg-foreground/5"></div>
      <div class="mt-3 h-4 w-11/12 rounded-md bg-foreground/5"></div>
      <div class="mt-3 h-4 w-3/4 rounded-md bg-foreground/5"></div>
    </div>

    <div v-else-if="phase === 'missing' || phase === 'error'" class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <IconAlertTriangleFilled class="size-10 text-muted-foreground/60" aria-hidden="true" />
      <h2 class="font-display text-xl font-medium tracking-[-0.02em]">{{ phase === 'missing' ? 'Note not found' : 'Couldn’t open this note' }}</h2>
      <p class="text-muted-foreground">{{ phase === 'missing' ? 'It may have been deleted, or it belongs to another browser.' : loadError }}</p>
      <Button v-if="phase === 'error'" variant="outline" @click="load"><IconRefresh aria-hidden="true" />Try again</Button>
    </div>

    <template v-else-if="session">
      <div v-if="snapshot.status === 'conflict'" class="mx-4 mb-2 flex flex-col gap-3 rounded-xl bg-destructive/10 p-3.5 text-[0.9375rem] sm:flex-row sm:items-center" role="alert">
        <p class="flex-1">This note was changed in another tab or window. Your edits here are not saved yet.</p>
        <div class="flex gap-2">
          <Button size="sm" variant="outline" @click="loadLatest">Load latest</Button>
          <Button size="sm" @click="session.keepMine()">Keep my version</Button>
        </div>
      </div>
      <div class="flex min-h-0 flex-1 flex-col" :class="cn(expanded && 'mx-auto w-full max-w-[52rem]')">
        <NoteSurface
          ref="surface"
          variant="sheet"
          :toolbar-position="mode === 'pane' ? 'top' : 'bottom'"
          :autofocus="startsEmpty ? 'title' : 'none'"
          :title="note?.title ?? ''"
          :content="note?.content ?? EMPTY_DOC"
          @title="session.edit({ title: $event })"
          @content="session.edit({ content: $event })"
          @save="session.flush()"
        />
      </div>
    </template>

    <ConfirmDeleteDialog v-model="confirmOpen" :title="note?.title ?? ''" :loading="deleting" @confirm="confirmDelete" />
  </div>
</template>
