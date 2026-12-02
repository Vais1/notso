<script setup lang="ts">
import { computed, inject, type Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { ToolbarButton } from 'reka-ui'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { shortcutLabel, type Action } from '@/lib/editor/toolbar'
import { cn } from '@/lib/utils'

const props = defineProps<{ action: Action; editor: Editor; compact?: boolean }>()
const tick = inject<Ref<number>>('editorTick')

const active = computed(() => (void tick?.value, props.action.isActive(props.editor)))
const disabled = computed(() => (void tick?.value, !props.action.canRun(props.editor)))
</script>

<template>
  <ActionTooltip :label="action.label" :hint="shortcutLabel(action.shortcut)" side="top">
    <ToolbarButton as-child>
      <Button
        variant="ghost"
        :size="compact ? 'icon' : 'icon-sm'"
        :aria-label="action.label"
        :aria-pressed="active"
        :disabled="disabled"
        :class="cn(active && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground')"
        @mousedown.prevent
        @click="action.run(editor)"
      >
        <component :is="action.icon" aria-hidden="true" />
      </Button>
    </ToolbarButton>
  </ActionTooltip>
</template>
