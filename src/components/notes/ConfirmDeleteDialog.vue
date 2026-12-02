<script setup lang="ts">
import { IconLoader2 } from '@tabler/icons-vue'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

defineProps<{ title: string; loading: boolean }>()
defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>({ required: true })
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent class="rounded-2xl sm:max-w-md">
      <AlertDialogHeader class="gap-1.5 text-left">
        <AlertDialogTitle class="font-display text-xl font-medium tracking-[-0.02em]">Delete this note?</AlertDialogTitle>
        <AlertDialogDescription>
          “{{ title || 'Untitled' }}” will be permanently deleted. This can't be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter class="gap-2">
        <AlertDialogCancel :disabled="loading" class="mt-0 h-10 rounded-lg border-input">Cancel</AlertDialogCancel>
        <Button variant="destructive" :disabled="loading" :aria-busy="loading || undefined" @click.prevent="$emit('confirm')">
          <IconLoader2 v-if="loading" class="animate-spin" aria-hidden="true" />
          Delete note
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
