<script setup lang="ts">
import { computed } from 'vue'
import { IconNotesFilled } from '@tabler/icons-vue'
import type { NoteIcon } from '@shared/note'
import { NOTE_ICON_META } from '@/lib/note-icons'

const props = defineProps<{ icon: NoteIcon; fallback?: boolean }>()
const component = computed(() => (props.icon === 'none' ? (props.fallback ? IconNotesFilled : undefined) : NOTE_ICON_META[props.icon].component))
</script>

<template>
  <component :is="component" v-if="component" aria-hidden="true" />
</template>
