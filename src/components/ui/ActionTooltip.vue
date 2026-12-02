<script setup lang="ts">
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

withDefaults(defineProps<{ label: string; hint?: string; side?: 'top' | 'bottom' }>(), { side: 'bottom' })
</script>

<template>
  <Tooltip>
    <TooltipTrigger as-child><slot /></TooltipTrigger>
    <TooltipContent :side="side">
      {{ label }}<span v-if="hint" class="ml-2 opacity-60">{{ hint }}</span>
    </TooltipContent>
  </Tooltip>
</template>
