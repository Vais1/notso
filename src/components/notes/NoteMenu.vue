<script setup lang="ts">
import { IconCheckFilled, IconCopyFilled, IconDotsVertical, IconPinFilled, IconTrashFilled } from '@tabler/icons-vue'
import { NOTE_COLORS, type NoteColor, type NoteSummary } from '@shared/note'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

defineProps<{ note: NoteSummary }>()
const emit = defineEmits<{ pin: [pinned: boolean]; color: [color: NoteColor]; duplicate: []; delete: [] }>()
const labels: Record<NoteColor, string> = { default: 'No colour', yellow: 'Yellow', pink: 'Pink', blue: 'Blue', green: 'Green', purple: 'Purple', teal: 'Teal' }
</script>

<template>
  <DropdownMenu>
    <ActionTooltip label="Note actions">
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon-sm" class="relative z-10 text-muted-foreground" aria-label="Note actions" @click.stop><IconDotsVertical aria-hidden="true" /></Button>
      </DropdownMenuTrigger>
    </ActionTooltip>
    <DropdownMenuContent align="end" class="w-44 rounded-xl border-0 p-1.5 shadow-floating">
      <DropdownMenuItem class="h-9 gap-2.5 rounded-lg" @select="emit('pin', !note.isPinned)">
        <IconPinFilled class="size-[18px]" aria-hidden="true" />{{ note.isPinned ? 'Unpin' : 'Pin' }}
      </DropdownMenuItem>
      <DropdownMenuItem class="h-9 gap-2.5 rounded-lg" @select="emit('duplicate')">
        <IconCopyFilled class="size-[18px]" aria-hidden="true" />Duplicate
      </DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger class="h-9 gap-2.5 rounded-lg">
          <span class="note-swatch size-[18px] rounded-full" :data-note-color="note.color" :class="note.color === 'default' && '!border-input !bg-card'"></span>Colour
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent class="w-40 rounded-xl border-0 p-1.5 shadow-floating">
          <DropdownMenuItem v-for="c in NOTE_COLORS" :key="c" class="h-9 gap-2.5 rounded-lg" @select="emit('color', c)">
            <span class="note-swatch size-[18px] rounded-full" :data-note-color="c" :class="c === 'default' && '!border-input !bg-card'"></span>
            <span class="flex-1">{{ labels[c] }}</span>
            <IconCheckFilled v-if="note.color === c" class="size-4" aria-hidden="true" />
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSeparator />
      <DropdownMenuItem class="h-9 gap-2.5 rounded-lg text-destructive focus:bg-destructive/10 focus:text-destructive" @select="emit('delete')">
        <IconTrashFilled class="size-[18px]" aria-hidden="true" />Delete
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
