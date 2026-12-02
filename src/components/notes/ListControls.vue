<script setup lang="ts">
import { IconCheckFilled, IconChevronDownFilled } from '@tabler/icons-vue'
import type { NoteColor } from '@shared/note'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { COLOR_LABELS, type SortKey } from '@/components/views/types'

defineProps<{ colors: NoteColor[]; summary?: string }>()
const filter = defineModel<NoteColor | 'all'>('filter', { required: true })
const sort = defineModel<SortKey>('sort', { required: true })

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'edited', label: 'Recently edited' },
  { key: 'created', label: 'Date created' },
  { key: 'title', label: 'Title A to Z' },
]
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <p v-if="summary" class="w-full text-[0.8125rem] text-muted-foreground" aria-hidden="true">{{ summary }}</p>
    <div v-if="colors.length > 1" class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by colour">
      <button
        type="button"
        :aria-pressed="filter === 'all'"
        class="h-8 rounded-full px-3.5 text-[0.8125rem] font-medium outline-none transition-[background-color,color] duration-300 focus-visible:ring-2 focus-visible:ring-ring"
        :class="filter === 'all' ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'"
        @click="filter = 'all'"
      >
        All
      </button>
      <button
        v-for="c in colors"
        :key="c"
        type="button"
        :aria-pressed="filter === c"
        :data-note-color="c"
        class="flex h-8 items-center gap-2 rounded-full px-3 text-[0.8125rem] font-medium outline-none transition-[background-color,color] duration-300 focus-visible:ring-2 focus-visible:ring-ring"
        :class="filter === c ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'"
        @click="filter = c"
      >
        <span class="note-swatch size-3 rounded-full" :class="c === 'default' && '!border-input !bg-card'"></span>{{ COLOR_LABELS[c] }}
      </button>
    </div>
    <span v-else></span>
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="sm" class="text-muted-foreground" :aria-label="`Sort: ${SORTS.find((s) => s.key === sort)!.label}`">
          {{ SORTS.find((s) => s.key === sort)!.label }}<IconChevronDownFilled class="!size-3.5 opacity-60" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-48 rounded-xl border-0 p-1.5 shadow-floating">
        <DropdownMenuItem v-for="s in SORTS" :key="s.key" class="h-9 gap-2.5 rounded-lg" @select="sort = s.key">
          <span class="flex-1">{{ s.label }}</span><IconCheckFilled v-if="sort === s.key" class="size-4" aria-hidden="true" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
