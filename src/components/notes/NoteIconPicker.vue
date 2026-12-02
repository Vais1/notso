<script setup lang="ts">
import { ref } from 'vue'
import { IconMoodPlus } from '@tabler/icons-vue'
import { NOTE_ICONS, type NoteIcon as NoteIconId } from '@shared/note'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { NOTE_ICON_META } from '@/lib/note-icons'
import NoteIcon from './NoteIcon.vue'

defineProps<{ modelValue: NoteIconId }>()
const emit = defineEmits<{ 'update:modelValue': [icon: NoteIconId] }>()
const open = ref(false)

function choose(icon: NoteIconId) {
  emit('update:modelValue', icon)
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open">
    <ActionTooltip label="Note icon">
      <PopoverTrigger as-child>
        <Button variant="ghost" size="icon-sm" aria-label="Note icon" :class="open && 'bg-accent text-foreground'">
          <NoteIcon v-if="modelValue !== 'none'" :icon="modelValue" />
          <IconMoodPlus v-else aria-hidden="true" />
        </Button>
      </PopoverTrigger>
    </ActionTooltip>
    <PopoverContent align="start" class="w-64 rounded-xl border-0 p-2 shadow-floating">
      <div class="grid grid-cols-6 gap-1" role="radiogroup" aria-label="Note icon">
        <button
          v-for="id in NOTE_ICONS.filter((i) => i !== 'none')"
          :key="id"
          type="button"
          role="radio"
          :aria-checked="modelValue === id"
          :aria-label="NOTE_ICON_META[id as Exclude<NoteIconId, 'none'>].label"
          :title="NOTE_ICON_META[id as Exclude<NoteIconId, 'none'>].label"
          class="grid size-9 place-content-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          :class="modelValue === id && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'"
          @click="choose(id)"
        >
          <NoteIcon :icon="id" class="size-5" />
        </button>
      </div>
      <Button v-if="modelValue !== 'none'" variant="ghost" size="sm" class="mt-1.5 w-full justify-start text-muted-foreground" @click="choose('none')">Remove icon</Button>
    </PopoverContent>
  </Popover>
</template>
