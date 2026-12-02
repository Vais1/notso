<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button, type ButtonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    label: string
    hint?: string
    pressed?: boolean
    tone?: 'default' | 'danger'
    size?: ButtonVariants['size']
    side?: 'top' | 'bottom'
    disabled?: boolean
    class?: HTMLAttributes['class']
  }>(),
  { size: 'icon-sm', side: 'bottom', tone: 'default' },
)
</script>

<template>
  <ActionTooltip :label="label" :hint="hint" :side="side">
    <Button
      v-bind="$attrs"
      variant="ghost"
      :size="props.size"
      :aria-label="label"
      :aria-pressed="pressed"
      :disabled="disabled"
      :class="cn(pressed && 'bg-accent text-foreground', tone === 'danger' && 'hover:bg-destructive/10 hover:text-destructive', props.class)"
    >
      <slot />
    </Button>
  </ActionTooltip>
</template>
