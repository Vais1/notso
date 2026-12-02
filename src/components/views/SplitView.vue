<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { IconLayoutGridFilled, IconLayoutListFilled, IconLayoutSidebarFilled, IconLayoutSidebarLeftCollapseFilled, IconNotesFilled, IconPinFilled, IconPlus } from '@tabler/icons-vue'
import type { Note, NoteSummary } from '@shared/note'
import NoteCard from '@/components/notes/NoteCard.vue'
import NotePanel from '@/components/notes/NotePanel.vue'
import NoteRow from '@/components/notes/NoteRow.vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import IconAction from '@/components/ui/IconAction.vue'
import { cn } from '@/lib/utils'
import type { NoteViewEmits } from './types'

const props = defineProps<{ pinned: NoteSummary[]; others: NoteSummary[]; routeId?: string }>()
const emit = defineEmits<NoteViewEmits & { (e: 'saved', note: Note): void; (e: 'removed', id: string): void; (e: 'select', id: string | undefined): void }>()

const all = computed(() => [...props.pinned, ...props.others])
const activeId = ref<string | undefined>(props.routeId)
const activeKey = ref<string>(props.routeId ?? '')
const collapsed = ref(false)
const expanded = ref(false)
const paneMode = ref<'grid' | 'rows'>('grid')
const panel = ref<InstanceType<typeof NotePanel>>()
const section = ref<HTMLElement>()
let drafts = 0

async function select(id: string | undefined, key?: string) {
  if (id && id === activeId.value) return
  if ((await panel.value?.finish()) === false) return
  activeId.value = id
  activeKey.value = key ?? id ?? ''
  emit('select', id)
}
const newNote = () => select(undefined, `new-${++drafts}`)

// Open the first note on arrival, and follow the address bar when it changes.
watch(
  () => [all.value.length, props.routeId] as const,
  ([count, id]) => {
    if (id && id !== activeId.value) void select(id)
    else if (!id && !activeKey.value && count) void select(all.value[0]!.id)
  },
  { immediate: true },
)

function onSaved(note: Note) {
  if (!activeId.value) {
    activeId.value = note.id
    emit('select', note.id)
  }
  emit('saved', note)
}

function onRemoved(id: string) {
  emit('removed', id)
  if (id === activeId.value) {
    activeId.value = undefined
    activeKey.value = ''
    emit('select', undefined)
    void nextTick(() => all.value[0] && select(all.value[0].id))
  }
}

type TransitionDocument = Document & { startViewTransition?: (update: () => Promise<void> | void) => { finished: Promise<void> } }
function toggleExpand() {
  const doc = document as TransitionDocument
  const apply = () => void (expanded.value = !expanded.value)
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !section.value) return apply()
  const el = section.value
  el.style.viewTransitionName = 'note-pane'
  void doc.startViewTransition(async () => {
    apply()
    await nextTick()
  }).finished.finally(() => (el.style.viewTransitionName = ''))
}
</script>

<template>
  <div
    class="mx-auto grid h-[calc(100dvh-4rem)] w-full max-w-[112rem] px-4 transition-[grid-template-columns,column-gap] duration-500 ease-(--ease-standard) sm:px-6"
    :style="{ gridTemplateColumns: collapsed ? '0px minmax(0,1fr)' : 'minmax(21rem,34rem) minmax(0,1fr)', columnGap: collapsed ? '0px' : '1.5rem' }"
  >
    <aside class="flex min-h-0 min-w-0 flex-col overflow-hidden" :inert="collapsed || undefined" :aria-hidden="collapsed">
      <h1 class="sr-only">Your notes</h1>
      <div class="flex items-center gap-2 pt-1.5 pr-3 pb-3 pl-1.5">
        <Button class="flex-1 justify-center" @click="newNote"><IconPlus aria-hidden="true" />New note</Button>
        <div class="flex items-center gap-1.5">
          <div class="inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label="List style">
            <ActionTooltip label="Cards">
              <Button variant="ghost" size="icon-sm" aria-label="Cards" :aria-pressed="paneMode === 'grid'" :class="paneMode === 'grid' ? 'bg-card text-foreground shadow-resting hover:bg-card' : 'text-muted-foreground'" @click="paneMode = 'grid'"><IconLayoutGridFilled aria-hidden="true" /></Button>
            </ActionTooltip>
            <ActionTooltip label="Rows">
              <Button variant="ghost" size="icon-sm" aria-label="Rows" :aria-pressed="paneMode === 'rows'" :class="paneMode === 'rows' ? 'bg-card text-foreground shadow-resting hover:bg-card' : 'text-muted-foreground'" @click="paneMode = 'rows'"><IconLayoutListFilled aria-hidden="true" /></Button>
            </ActionTooltip>
          </div>
        </div>
      </div>
      <div class="pr-3 pb-3 pl-1.5"><slot name="controls" /></div>
      <div class="min-h-0 flex-1 overflow-y-auto pt-1.5 pr-3 pb-10 pl-1.5 [mask-image:linear-gradient(to_bottom,black_calc(100%-2rem),transparent)]">
        <div class="flex flex-col gap-6">
          <section v-if="pinned.length" aria-labelledby="split-pinned">
            <h2 id="split-pinned" class="mb-2 flex items-center gap-1.5 px-1 text-[0.8125rem] font-medium text-muted-foreground"><IconPinFilled class="size-3.5" aria-hidden="true" />Pinned</h2>
            <TransitionGroup name="bento" tag="div" :class="paneMode === 'grid' ? 'grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr))]' : 'flex flex-col gap-2'">
              <template v-for="note in pinned" :key="note.id">
                <NoteCard v-if="paneMode === 'grid'" :note="note" :selected="note.id === activeId" @open="select(note.id)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
                <NoteRow v-else :note="note" :selected="note.id === activeId" @open="select(note.id)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
              </template>
            </TransitionGroup>
          </section>
          <section v-if="others.length" aria-labelledby="split-others">
            <h2 id="split-others" class="mb-2 px-1 text-[0.8125rem] font-medium text-muted-foreground" :class="{ 'sr-only': !pinned.length }">All notes</h2>
            <TransitionGroup name="bento" tag="div" :class="paneMode === 'grid' ? 'grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr))]' : 'flex flex-col gap-2'">
              <template v-for="note in others" :key="note.id">
                <NoteCard v-if="paneMode === 'grid'" :note="note" :selected="note.id === activeId" @open="select(note.id)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
                <NoteRow v-else :note="note" :selected="note.id === activeId" @open="select(note.id)" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
              </template>
            </TransitionGroup>
          </section>
          <p v-if="!pinned.length && !others.length" class="py-10 text-center text-muted-foreground">No notes here yet.</p>
        </div>
      </div>
    </aside>

    <section ref="section" :class="cn('flex min-h-0 min-w-0 flex-col overflow-hidden bg-card shadow-raised', expanded ? 'fixed inset-0 z-50 rounded-none' : 'relative rounded-t-3xl')" aria-label="Note editor">
      <NotePanel
        v-if="activeKey"
        :id="activeId"
        :key="activeKey"
        ref="panel"
        mode="pane"
        :expanded="expanded"
        :summary="all.find((n) => n.id === activeId)"
        @saved="onSaved"
        @removed="onRemoved"
        @close="() => undefined"
        @toggle-expand="toggleExpand"
      >
        <template #lead>
          <IconAction :label="collapsed ? 'Show notes list' : 'Hide notes list'" :pressed="collapsed" @click="collapsed = !collapsed">
            <IconLayoutSidebarFilled v-if="collapsed" aria-hidden="true" />
            <IconLayoutSidebarLeftCollapseFilled v-else aria-hidden="true" />
          </IconAction>
        </template>
      </NotePanel>
      <div v-else class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <IconNotesFilled class="size-12 text-muted-foreground/50" aria-hidden="true" />
        <h2 class="font-display text-xl font-medium tracking-[-0.02em]">Pick a note, or write a new one</h2>
        <p class="max-w-xs text-muted-foreground">Your notes open here, so you can read and write side by side.</p>
        <Button @click="newNote"><IconPlus aria-hidden="true" />New note</Button>
      </div>
    </section>
  </div>
</template>
