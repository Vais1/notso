<script setup lang="ts">
import { computed } from 'vue'
import { IconAlertTriangleFilled, IconCheckFilled, IconLoader2 } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import type { SaveStatus } from '@/lib/autosave'

const props = defineProps<{ status: SaveStatus; message: string }>()
defineEmits<{ retry: [] }>()

const label = computed(
  () => ({ saved: 'Saved', dirty: 'Unsaved changes', saving: 'Saving…', error: props.message || 'Couldn’t save', conflict: 'Out of date' })[props.status],
)
const bad = computed(() => props.status === 'error' || props.status === 'conflict')
</script>

<template>
  <div class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8125rem]" :class="bad ? 'bg-destructive/10 text-destructive' : 'text-muted-foreground'" role="status" aria-live="polite" data-testid="save-status" :data-status="status">
    <IconLoader2 v-if="status === 'saving'" class="size-4 animate-spin" aria-hidden="true" />
    <IconCheckFilled v-else-if="status === 'saved'" class="size-4" aria-hidden="true" />
    <IconAlertTriangleFilled v-else-if="bad" class="size-4" aria-hidden="true" />
    <span v-else class="size-1.5 rounded-full bg-muted-foreground" aria-hidden="true"></span>
    <span class="max-w-[9rem] truncate sm:max-w-xs">{{ label }}</span>
    <Button v-if="status === 'error'" type="button" variant="ghost" size="xs" class="-mr-1 h-6 text-foreground underline underline-offset-2" @click="$emit('retry')">Retry</Button>
  </div>
</template>
