<script setup lang="ts">
import { IconPinFilled, IconSortDescending } from '@tabler/icons-vue'
import type { NoteSummary } from '@shared/note'
import HighlightedText from '@/components/notes/HighlightedText.vue'
import NoteIcon from '@/components/notes/NoteIcon.vue'
import NoteMenu from '@/components/notes/NoteMenu.vue'
import { useLayout } from '@/composables/useLayout'
import { formatFull, formatUpdated } from '@/lib/date'
import { COLOR_LABELS, type NoteViewEmits, type SortKey } from './types'

defineProps<{ pinned: NoteSummary[]; others: NoteSummary[]; sort: SortKey }>()
const { morphing } = useLayout()
const emit = defineEmits<NoteViewEmits & { (e: 'sort', key: SortKey): void }>()

const shortDate = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })

function openRow(event: MouseEvent, note: NoteSummary) {
  if ((event.target as HTMLElement).closest('button, a[href]')) return
  emit('open', note, event.currentTarget as HTMLElement)
}
function openLink(event: MouseEvent, note: NoteSummary) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  emit('open', note, (event.currentTarget as HTMLElement).closest('tr') as HTMLElement)
}
const headers: { key: SortKey | null; label: string; cls: string }[] = [
  { key: 'title', label: 'Note', cls: '' },
  { key: null, label: 'Preview', cls: 'hidden lg:table-cell' },
  { key: null, label: 'Colour', cls: 'hidden md:table-cell' },
  { key: 'edited', label: 'Edited', cls: 'hidden sm:table-cell' },
  { key: 'created', label: 'Created', cls: 'hidden md:table-cell' },
]
</script>

<template>
  <div class="overflow-x-auto rounded-2xl bg-card shadow-resting">
    <table class="w-full table-fixed text-left">
      <caption class="sr-only">Notes</caption>
      <thead>
        <tr class="text-[0.8125rem] text-muted-foreground">
          <th v-for="h in headers" :key="h.label" scope="col" class="px-4 py-3 font-medium" :class="[h.cls, h.label === 'Note' ? 'w-[34%]' : h.label === 'Preview' ? 'w-[32%]' : '']" :aria-sort="h.key && h.key === sort ? 'descending' : undefined">
            <button v-if="h.key" type="button" class="inline-flex items-center gap-1 rounded-md outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" :class="h.key === sort && 'text-foreground'" @click="emit('sort', h.key)">
              {{ h.label }}<IconSortDescending v-if="h.key === sort" class="size-3.5" aria-hidden="true" />
            </button>
            <template v-else>{{ h.label }}</template>
          </th>
          <th scope="col" class="w-12 px-2"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="note in [...pinned, ...others]" :key="note.id" :data-note-id="note.id" :data-note-color="note.color" :style="morphing ? { viewTransitionName: `n-${note.id}` } : undefined" class="group cursor-pointer text-[0.9375rem] transition-colors duration-200 hover:bg-accent/70" @click="openRow($event, note)">
          <td class="px-4 py-3">
            <div class="flex items-center gap-3">
              <NoteIcon :icon="note.icon" fallback class="size-5 shrink-0 text-muted-foreground" />
              <a :href="`/notes/${note.id}`" class="min-w-0 truncate rounded-md font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring" :class="!note.title && 'text-muted-foreground'" @click="openLink($event, note)"><HighlightedText :text="note.title || 'Untitled'" /></a>
              <IconPinFilled v-if="note.isPinned" class="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" role="img" />
            </div>
          </td>
          <td class="hidden truncate px-4 py-3 text-foreground/75 lg:table-cell"><HighlightedText :text="note.preview" /></td>
          <td class="hidden px-4 py-3 md:table-cell">
            <span class="inline-flex items-center gap-2 text-muted-foreground"><span class="note-swatch size-3 rounded-full" :class="note.color === 'default' && '!border-input !bg-card'"></span>{{ COLOR_LABELS[note.color] }}</span>
          </td>
          <td class="hidden px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums sm:table-cell" :title="formatFull(note.updatedAt)">{{ formatUpdated(note.updatedAt) }}</td>
          <td class="hidden px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums md:table-cell">{{ shortDate(note.createdAt) }}</td>
          <td class="px-2 py-1.5">
            <NoteMenu :note="note" @pin="emit('pin', note, $event)" @color="emit('color', note, $event)" @duplicate="emit('duplicate', note)" @delete="emit('delete', note)" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
