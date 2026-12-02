<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconAlertTriangleFilled, IconBulbFilled, IconRefresh, IconSearchFilled, IconSparklesFilled } from '@tabler/icons-vue'
import { NOTE_COLORS, type NoteColor, type NoteSummary } from '@shared/note'
import AppHeader from '@/components/layout/AppHeader.vue'
import ConfirmDeleteDialog from '@/components/notes/ConfirmDeleteDialog.vue'
import ListControls from '@/components/notes/ListControls.vue'
import NoteComposer from '@/components/notes/NoteComposer.vue'
import NoteSheet from '@/components/notes/NoteSheet.vue'
import ShortcutsDialog from '@/components/notes/ShortcutsDialog.vue'
import BentoView from '@/components/views/BentoView.vue'
import BoardView from '@/components/views/BoardView.vue'
import CardsView from '@/components/views/CardsView.vue'
import ListView from '@/components/views/ListView.vue'
import SplitView from '@/components/views/SplitView.vue'
import TableView from '@/components/views/TableView.vue'
import type { SortKey } from '@/components/views/types'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useDebounced } from '@/composables/useDebounced'
import { useLayout } from '@/composables/useLayout'
import { useNotesList } from '@/composables/useNotesList'
import { useToast } from '@/composables/useToast'
import { SAMPLE_NOTES } from '@/lib/sample-notes'
import { ApiClientError, notesApi } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const list = useNotesList()
const { effective } = useLayout()
const composer = ref<InstanceType<typeof NoteComposer>>()
const shortcutsOpen = ref(false)

const routeQuery = () => (typeof route.query.q === 'string' ? route.query.q : '')
const query = ref(routeQuery())
const committed = useDebounced(query, 220)
const activeQuery = computed(() => routeQuery().trim())
const routeId = computed(() => (typeof route.params.id === 'string' ? route.params.id : undefined))
const sheetId = computed(() => (effective.value === 'split' ? undefined : routeId.value))

watch(committed, (q) => {
  const next = q.trim()
  if (next !== activeQuery.value) void router.replace({ query: next ? { q: next } : {} })
})
watch(activeQuery, (q) => void list.load(q || undefined), { immediate: true })
watch(routeQuery, (q) => {
  if (q.trim() !== query.value.trim()) query.value = q
})
// A note open in the split view should not pop up as a sheet when the layout changes.
watch(effective, (now, before) => {
  if (before === 'split' && now !== 'split' && routeId.value) void router.replace({ name: 'notes', query: route.query })
})

const SORT_KEYS: SortKey[] = ['edited', 'created', 'title']
const stored = (() => {
  try {
    return localStorage.getItem('notso-sort')
  } catch {
    return null
  }
})()
const sort = ref<SortKey>(SORT_KEYS.includes(stored as SortKey) ? (stored as SortKey) : 'edited')
watch(sort, (value) => {
  try {
    localStorage.setItem('notso-sort', value)
  } catch {
    // The choice then lasts for this session only.
  }
})

const compare: Record<SortKey, (a: NoteSummary, b: NoteSummary) => number> = {
  edited: (a, b) => b.updatedAt - a.updatedAt,
  created: (a, b) => b.createdAt - a.createdAt,
  title: (a, b) => (a.title || '\uffff').localeCompare(b.title || '\uffff', undefined, { sensitivity: 'base' }),
}

const colorFilter = ref<NoteColor | 'all'>('all')
const colorsInUse = computed(() => NOTE_COLORS.filter((c) => list.notes.value.some((n) => n.color === c)))
const visible = computed(() => {
  const all = colorFilter.value === 'all' ? list.notes.value : list.notes.value.filter((n) => n.color === colorFilter.value)
  return [...all].sort(compare[sort.value])
})
const pinned = computed(() => visible.value.filter((n) => n.isPinned))
const others = computed(() => visible.value.filter((n) => !n.isPinned))
watch(colorsInUse, (used) => {
  if (colorFilter.value !== 'all' && !used.includes(colorFilter.value)) colorFilter.value = 'all'
})
const terms = computed(() => activeQuery.value.split(/\s+/).filter(Boolean).slice(0, 6))
provide('searchTerms', terms)
const searchSummary = computed(() => {
  if (!activeQuery.value || list.status.value !== 'ready') return ''
  const n = list.notes.value.length
  return `${n} ${n === 1 ? 'result' : 'results'} for “${activeQuery.value}”`
})
const showControls = computed(() => list.notes.value.length > 1 || colorsInUse.value.length > 1 || !!searchSummary.value)

/** Enter in the search box opens the top result straight away, without waiting for the typing pause. */
async function onSearchSubmit() {
  const q = query.value.trim()
  if (q !== activeQuery.value) await router.replace({ query: q ? { q } : {} })
  await list.load(q || undefined)
  const first = [...pinned.value, ...others.value][0]
  if (!first) return
  if (effective.value === 'split') onSelect(first.id)
  else openNote(first, document.querySelector<HTMLElement>(`[data-note-id="${first.id}"]`) as HTMLElement)
}

type TransitionDocument = Document & { startViewTransition?: (update: () => Promise<void> | void) => { finished: Promise<void> } }
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A note opens out of its card and closes back into it. Browsers without View Transitions just switch. */
function morph(card: HTMLElement | null, update: () => Promise<unknown>, ready: () => boolean, afterRender: () => HTMLElement | null) {
  const doc = document as TransitionDocument
  if (!doc.startViewTransition || reducedMotion()) {
    void update()
    return
  }
  if (card) card.style.viewTransitionName = 'note-morph'
  const transition = doc.startViewTransition(async () => {
    await update()
    // Rendering is paused inside this callback, so wait on Vue ticks (never animation frames).
    for (let i = 0; i < 30 && !ready(); i++) await nextTick()
    if (card) card.style.viewTransitionName = ''
    const target = afterRender()
    if (target) target.style.viewTransitionName = 'note-morph'
  })
  void transition.finished.finally(() => {
    if (card) card.style.viewTransitionName = ''
    document.querySelectorAll<HTMLElement>('[data-note-id], .note-sheet').forEach((el) => (el.style.viewTransitionName = ''))
  })
}

function openNote(note: NoteSummary, card: HTMLElement) {
  morph(
    card,
    () => router.push({ name: 'note', params: { id: note.id }, query: route.query }),
    () => !!document.querySelector('.note-sheet'),
    () => document.querySelector<HTMLElement>('.note-sheet'),
  )
}

function closeSheet() {
  const id = sheetId.value
  morph(
    null,
    () => router.push({ name: 'notes', query: route.query }),
    () => !document.querySelector('.note-sheet') && (!id || !!document.querySelector(`[data-note-id="${id}"]`)),
    () => (id ? document.querySelector<HTMLElement>(`[data-note-id="${id}"]`) : null),
  )
}

const selected = computed(() => (sheetId.value ? list.notes.value.find((n) => n.id === sheetId.value) : undefined))

function onSelect(id: string | undefined) {
  if (id === routeId.value) return
  void router.replace(id ? { name: 'note', params: { id }, query: route.query } : { name: 'notes', query: route.query })
}

async function duplicate(note: NoteSummary) {
  try {
    const full = await notesApi.get(note.id)
    const copy = await notesApi.create({ title: `${full.title || 'Untitled'} (copy)`.slice(0, 120), content: full.content, color: full.color, icon: full.icon })
    list.upsert(copy)
    toast.success('Note duplicated')
  } catch (error) {
    toast.error(error instanceof ApiClientError ? error.message : 'Could not duplicate the note.')
  }
}

const addingSamples = ref(false)

/** Fills an empty workspace with example notes, saved through the same API as any other note. */
async function addSamples() {
  addingSamples.value = true
  try {
    for (const sample of SAMPLE_NOTES) await notesApi.create(sample)
    await list.load()
    toast.success('Sample notes added')
  } catch (error) {
    toast.error(error instanceof ApiClientError ? error.message : 'Could not add the sample notes.')
    await list.load()
  } finally {
    addingSamples.value = false
  }
}

const toDelete = ref<NoteSummary | null>(null)
const deleting = ref(false)
const confirmOpen = computed({
  get: () => toDelete.value !== null,
  set: (open) => {
    if (!open && !deleting.value) toDelete.value = null
  },
})
async function confirmDelete() {
  const note = toDelete.value
  if (!note) return
  deleting.value = true
  const removed = await list.remove(note)
  deleting.value = false
  if (removed) {
    toDelete.value = null
    toast.success('Note deleted')
    if (routeId.value === note.id) onSelect(undefined)
  }
}

const actions = {
  onPin: (n: NoteSummary, pinned: boolean) => void list.setPinned(n, pinned),
  onColor: (n: NoteSummary, color: NoteColor) => void list.setColor(n, color),
  onDuplicate: (n: NoteSummary) => void duplicate(n),
  onDelete: (n: NoteSummary) => (toDelete.value = n),
}

function onKey(event: KeyboardEvent) {
  const typing = (event.target as HTMLElement).closest('input, textarea, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="menu"]')
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key.toLowerCase() === 'n' && !sheetId.value && effective.value !== 'split') {
    event.preventDefault()
    composer.value?.begin('note')
  } else if (event.key === '?') {
    event.preventDefault()
    shortcutsOpen.value = true
  }
}
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <AppHeader v-model:query="query" :wide="effective === 'split'" @shortcuts="shortcutsOpen = true" @submit="onSearchSubmit" />

  <SplitView
    v-if="effective === 'split' && list.status.value !== 'loading'"
    :pinned="pinned"
    :others="others"
    :route-id="routeId"
    v-bind="actions"
    @open="() => undefined"
    @saved="list.upsert"
    @removed="list.dropLocal"
    @select="onSelect"
  >
    <template #empty>
      <Button v-if="!activeQuery" variant="outline" :disabled="addingSamples" @click="addSamples"><IconSparklesFilled aria-hidden="true" />Add sample notes</Button>
    </template>
    <template #controls><ListControls v-if="showControls" v-model:filter="colorFilter" v-model:sort="sort" :colors="colorsInUse" :summary="searchSummary" /></template>
  </SplitView>

  <main v-else class="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10" :aria-busy="list.status.value === 'loading' || list.refreshing.value">
    <h1 class="sr-only">{{ activeQuery ? 'Search results' : 'Your notes' }}</h1>
    <p class="sr-only" role="status" aria-live="polite">{{ list.status.value === 'ready' && activeQuery ? `${list.notes.value.length} matching notes` : '' }}</p>

    <NoteComposer v-if="!activeQuery && effective !== 'split'" ref="composer" class="mb-8" @saved="list.upsert" @removed="list.dropLocal" />

    <div v-if="showControls && list.status.value === 'ready'" class="mb-6"><ListControls v-model:filter="colorFilter" v-model:sort="sort" :colors="colorsInUse" :summary="searchSummary" /></div>

    <div v-if="list.status.value === 'loading'" class="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(15.5rem,1fr))]" aria-label="Loading notes" role="status">
      <div v-for="(h, n) in ['h-40', 'h-40', 'h-40', 'h-40', 'h-40', 'h-40']" :key="n" class="animate-pulse rounded-2xl bg-muted p-4" :class="h">
        <div class="h-4 w-2/3 rounded-md bg-foreground/5"></div>
        <div class="mt-4 h-3 w-full rounded-md bg-foreground/5"></div>
        <div class="mt-2.5 h-3 w-4/5 rounded-md bg-foreground/5"></div>
      </div>
    </div>

    <EmptyState v-else-if="list.status.value === 'error'" :icon="IconAlertTriangleFilled" title="Couldn't load your notes" :description="list.errorMessage.value">
      <Button variant="outline" @click="list.load(activeQuery || undefined)"><IconRefresh aria-hidden="true" />Try again</Button>
    </EmptyState>

    <EmptyState v-else-if="list.notes.value.length === 0 && activeQuery" :icon="IconSearchFilled" title="No matching notes" :description="`Nothing found for “${activeQuery}”. Try a different word.`">
      <Button variant="outline" @click="query = ''">Clear search</Button>
    </EmptyState>

    <EmptyState v-else-if="list.notes.value.length === 0" :icon="IconBulbFilled" title="Notes you add appear here" description="Press N or tap the bar above. Everything saves as you type and stays private to this browser.">
      <Button variant="outline" :disabled="addingSamples" @click="addSamples"><IconSparklesFilled aria-hidden="true" />Add sample notes</Button>
    </EmptyState>

    <div v-else class="transition-opacity duration-300" :class="cn(list.refreshing.value && 'opacity-60')">
      <CardsView v-if="effective === 'cards'" :pinned="pinned" :others="others" v-bind="actions" @open="openNote" />
      <BentoView v-else-if="effective === 'bento'" :pinned="pinned" :others="others" v-bind="actions" @open="openNote" />
      <BoardView v-else-if="effective === 'board'" :pinned="pinned" :others="others" v-bind="actions" @open="openNote" />
      <TableView v-else-if="effective === 'table'" :pinned="pinned" :others="others" :sort="sort" v-bind="actions" @open="openNote" @sort="sort = $event" />
      <ListView v-else :pinned="pinned" :others="others" v-bind="actions" @open="openNote" />
      <p v-if="!pinned.length && !others.length" class="py-12 text-center text-muted-foreground">No notes in this colour yet.</p>
    </div>
  </main>

  <NoteSheet v-if="sheetId" :id="sheetId" :key="sheetId" :summary="selected" @close="closeSheet" @saved="list.upsert" @removed="list.dropLocal" />
  <ConfirmDeleteDialog v-model="confirmOpen" :title="toDelete?.title ?? ''" :loading="deleting" @confirm="confirmDelete" />
  <ShortcutsDialog v-model="shortcutsOpen" />
</template>
