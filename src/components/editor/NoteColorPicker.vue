<script setup lang="ts">
import { ref } from 'vue'
import { IconCheckFilled, IconPaletteFilled } from '@tabler/icons-vue'
import { NOTE_COLORS, type NoteColor } from '@shared/note'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

defineProps<{ modelValue: NoteColor }>()
const emit = defineEmits<{ 'update:modelValue': [color: NoteColor] }>()
const open = ref(false)

const labels: Record<NoteColor, string> = { default: 'No colour', yellow: 'Yellow', pink: 'Pink', blue: 'Blue', green: 'Green', purple: 'Purple', teal: 'Teal' }

function choose(color: NoteColor) {
  emit('update:modelValue', color)
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open">
    <ActionTooltip label="Note colour">
      <PopoverTrigger as-child>
        <Button variant="ghost" size="icon-sm" aria-label="Note colour" class="relative z-10" :class="open && 'bg-accent text-foreground'">
          <IconPaletteFilled aria-hidden="true" />
        </Button>
      </PopoverTrigger>
    </ActionTooltip>
    <PopoverContent align="end" class="w-auto rounded-xl p-2">
      <div class="flex items-center gap-1.5" role="radiogroup" aria-label="Note colour">
        <button
          v-for="color in NOTE_COLORS"
          :key="color"
          type="button"
          role="radio"
          :aria-checked="modelValue === color"
          :aria-label="labels[color]"
          :title="labels[color]"
          :data-note-color="color"
          class="note-swatch grid size-8 place-content-center rounded-full outline-none transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring"
          :class="color === 'default' ? '!border-input !bg-card' : ''"
          @click="choose(color)"
        >
          <IconCheckFilled v-if="modelValue === color" class="size-4 text-foreground" aria-hidden="true" />
        </button>
      </div>
    </PopoverContent>
  </Popover>
</template>
