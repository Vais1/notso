<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { IconCheckFilled, IconChevronDownFilled } from '@tabler/icons-vue'
import { ToolbarButton as RekaToolbarButton } from 'reka-ui'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { shortcutLabel, type ToolbarItem } from '@/lib/editor/toolbar'
import { cn } from '@/lib/utils'
import ToolbarButton from './ToolbarButton.vue'

const props = defineProps<{ item: ToolbarItem; editor: Editor; compact: boolean; inline?: boolean }>()
const emit = defineEmits<{ link: [] }>()
const tick = inject<Ref<number>>('editorTick')

const open = ref(false)

const currentOption = computed(() => {
  void tick?.value
  if (props.item.kind !== 'menu') return undefined
  return props.item.options.find((o) => o.isActive(props.editor)) ?? props.item.fallback
})
const paletteCurrent = computed(() => (void tick?.value, props.item.kind === 'palette' ? props.item.current(props.editor) : null))
const paletteDisabled = computed(() => (void tick?.value, props.item.kind === 'palette' ? !props.item.canRun(props.editor) : false))
const linkActive = computed(() => (void tick?.value, props.editor.isActive('link')))

function applyColor(css: string | null) {
  if (props.item.kind === 'palette') props.item.apply(props.editor, css)
  open.value = false
}
const activeClass = 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'
</script>

<template>
  <ToolbarButton v-if="item.kind === 'button'" :action="item.action" :editor="editor" :compact="compact" />

  <template v-else-if="item.kind === 'menu'">
    <div v-if="inline" class="flex gap-0.5" role="group" :aria-label="item.label">
      <ToolbarButton v-for="option in item.options" :key="option.id" :action="option" :editor="editor" :compact="compact" />
    </div>
    <DropdownMenu v-else v-model:open="open">
      <ActionTooltip :label="item.label" side="top">
        <DropdownMenuTrigger as-child>
          <RekaToolbarButton as-child>
            <Button
              variant="ghost"
              :aria-label="`${item.label}: ${currentOption?.label}`"
              :size="item.id === 'block' && !compact ? 'sm' : compact ? 'icon' : 'icon-sm'"
              :class="cn('gap-1', item.id === 'block' && !compact ? 'w-[8.25rem] justify-between px-2.5' : 'w-12', open && 'bg-accent text-foreground')"
              @mousedown.prevent
            >
              <component :is="currentOption?.icon" aria-hidden="true" />
              <span v-if="item.id === 'block' && !compact" class="flex-1 truncate text-left text-[0.8125rem] text-foreground">{{ currentOption?.label }}</span>
              <IconChevronDownFilled class="!size-3.5 opacity-60" aria-hidden="true" />
            </Button>
          </RekaToolbarButton>
        </DropdownMenuTrigger>
      </ActionTooltip>
      <DropdownMenuContent side="top" align="start" class="min-w-48 rounded-xl p-1.5" @close-auto-focus.prevent>
        <DropdownMenuItem v-for="option in item.options" :key="option.id" class="h-9 gap-2.5 rounded-lg" @select="option.run(editor)">
          <component :is="option.icon" class="size-[18px] text-muted-foreground" aria-hidden="true" />
          <span class="flex-1">{{ option.label }}</span>
          <span v-if="option.shortcut" class="text-xs text-muted-foreground">{{ shortcutLabel(option.shortcut) }}</span>
          <IconCheckFilled v-if="option === currentOption" class="size-4" aria-hidden="true" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </template>

  <template v-else-if="item.kind === 'palette'">
    <div v-if="inline" class="flex items-center gap-1 px-1" role="group" :aria-label="item.label">
      <component :is="item.icon" class="size-[18px] text-muted-foreground" aria-hidden="true" />
      <button
        v-for="swatch in item.swatches"
        :key="swatch.id"
        type="button"
        :aria-label="`${item.label}: ${swatch.label}`"
        :aria-pressed="paletteCurrent === swatch.css"
        :disabled="paletteDisabled"
        class="size-6 shrink-0 rounded-full border border-input outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
        :class="paletteCurrent === swatch.css ? 'outline-2 outline-offset-1 outline-foreground' : ''"
        :style="{ background: swatch.css }"
        @mousedown.prevent
        @click="applyColor(swatch.css)"
      ></button>
      <Button variant="outline" size="xs" :disabled="paletteDisabled" :aria-label="item.clearLabel" class="rounded-full" @mousedown.prevent @click="applyColor(null)">None</Button>
    </div>
    <Popover v-else v-model:open="open">
      <ActionTooltip :label="item.label" side="top">
        <PopoverTrigger as-child>
          <RekaToolbarButton as-child>
            <Button
              variant="ghost"
              :size="compact ? 'icon' : 'icon-sm'"
              :aria-label="item.label"
              :disabled="paletteDisabled"
              class="relative"
              :class="paletteCurrent && 'bg-accent text-foreground'"
              @mousedown.prevent
            >
              <component :is="item.icon" aria-hidden="true" />
              <span v-if="paletteCurrent" class="absolute right-1 bottom-1 size-2 rounded-full ring-1 ring-card" :style="{ background: paletteCurrent }"></span>
            </Button>
          </RekaToolbarButton>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent side="top" class="w-auto rounded-xl p-2" @close-auto-focus.prevent>
        <div class="flex flex-col gap-1.5">
          <div class="flex items-center gap-1.5">
            <button
              v-for="swatch in item.swatches"
              :key="swatch.id"
              type="button"
              :aria-label="swatch.label"
              :aria-pressed="paletteCurrent === swatch.css"
              :title="swatch.label"
              class="grid size-7 place-content-center rounded-full border border-input outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring"
              :style="{ background: swatch.css }"
              @mousedown.prevent
              @click="applyColor(swatch.css)"
            >
              <IconCheckFilled v-if="paletteCurrent === swatch.css" class="size-3.5 text-foreground" aria-hidden="true" />
            </button>
          </div>
          <Button variant="ghost" size="sm" class="justify-start" @mousedown.prevent @click="applyColor(null)">{{ item.clearLabel }}</Button>
        </div>
      </PopoverContent>
    </Popover>
  </template>

  <ActionTooltip v-else :label="item.label" :hint="shortcutLabel('Mod+K')" side="top">
    <RekaToolbarButton as-child>
      <Button
        variant="ghost"
        :size="compact ? 'icon' : 'icon-sm'"
        :aria-label="item.label"
        :aria-pressed="linkActive"
        :class="cn(linkActive && activeClass)"
        data-tb-id="link"
        @mousedown.prevent
        @click="emit('link')"
      >
        <component :is="item.icon" aria-hidden="true" />
      </Button>
    </RekaToolbarButton>
  </ActionTooltip>
</template>
