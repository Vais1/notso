<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, toRef } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { IconDotsFilled, IconExternalLinkFilled, IconLinkOff } from '@tabler/icons-vue'
import { ToolbarRoot, ToolbarSeparator } from 'reka-ui'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useEditorTick } from '@/composables/useEditorTick'
import { toolbarGroups, type ToolbarItem } from '@/lib/editor/toolbar'
import { isSafeHref } from '@shared/doc'
import ToolbarItemView from './ToolbarItemView.vue'

const props = defineProps<{ editor: Editor | undefined }>()
const tick = useEditorTick(toRef(props, 'editor'))
provide('editorTick', tick)

const SEPARATOR = 13
const GAP = 2
const frame = ref<HTMLElement>()
const width = ref(1024)
const compact = computed(() => width.value < 560)
const button = computed(() => (compact.value ? 40 : 32))

const itemWidth = (item: ToolbarItem) => (item.kind === 'menu' ? (item.id === 'block' && !compact.value ? 132 : 48) : button.value)

const layout = computed(() => {
  const widths = toolbarGroups.map((g) => g.items.reduce((sum, item, i) => sum + itemWidth(item) + (i ? GAP : 0), 0))
  const total = widths.reduce((sum, w, i) => sum + w + (i ? SEPARATOR : 0), 0)
  if (total <= width.value) return { visible: toolbarGroups, overflow: [] }
  let used = button.value + SEPARATOR
  let count = 0
  for (const w of widths) {
    const need = w + (count ? SEPARATOR : 0)
    if (used + need > width.value) break
    used += need
    count++
  }
  return { visible: toolbarGroups.slice(0, count), overflow: toolbarGroups.slice(count) }
})

const itemKey = (item: ToolbarItem) => (item.kind === 'button' ? item.action.id : item.kind === 'link' ? 'link' : item.id)

const moreOpen = ref(false)
const linkOpen = ref(false)
const linkUrl = ref('')
const linkError = ref('')

const linkTarget = computed(() => {
  void tick.value
  const e = props.editor
  return !!e && (e.isActive('link') || !e.state.selection.empty)
})

function openLink() {
  const e = props.editor
  if (!e) return
  moreOpen.value = false
  linkUrl.value = (e.getAttributes('link').href as string | undefined) ?? ''
  linkError.value = ''
  linkOpen.value = true
}

function normalizeUrl(raw: string): string {
  const value = raw.trim()
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return value
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `mailto:${value}`
  return `https://${value}`
}

function applyLink() {
  const e = props.editor
  if (!e) return
  const value = linkUrl.value.trim()
  if (!value) return removeLink()
  const href = normalizeUrl(value)
  if (!isSafeHref(href)) {
    linkError.value = 'Enter a web address, email or phone number.'
    return
  }
  e.chain().focus().extendMarkRange('link').setLink({ href }).run()
  linkOpen.value = false
}

function removeLink() {
  props.editor?.chain().focus().extendMarkRange('link').unsetLink().run()
  linkOpen.value = false
}

function followLink() {
  const href = props.editor?.getAttributes('link').href as string | undefined
  if (href) window.open(href, '_blank', 'noopener,noreferrer')
}

let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => entry && (width.value = entry.contentRect.width))
  if (frame.value) observer.observe(frame.value)
})
onBeforeUnmount(() => observer?.disconnect())

defineExpose({ openLink })
</script>

<template>
  <Popover v-model:open="linkOpen">
    <PopoverAnchor as-child>
      <div ref="frame" class="w-full">
        <ToolbarRoot aria-label="Formatting" class="flex min-h-8 items-center justify-center" loop>
          <template v-if="editor">
            <template v-for="(group, index) in layout.visible" :key="group.id">
              <ToolbarSeparator v-if="index" class="mx-1.5 h-4 w-px shrink-0 bg-border" />
              <div class="flex gap-0.5" role="group">
                <ToolbarItemView v-for="item in group.items" :key="itemKey(item)" :item="item" :editor="editor" :compact="compact" @link="openLink" />
              </div>
            </template>

            <template v-if="layout.overflow.length">
              <ToolbarSeparator class="mx-1.5 h-4 w-px shrink-0 bg-border" />
              <Popover v-model:open="moreOpen">
                <ActionTooltip label="More formatting" side="top">
                  <PopoverTrigger as-child>
                    <Button variant="ghost" :size="compact ? 'icon' : 'icon-sm'" aria-label="More formatting" :class="moreOpen && 'bg-accent text-foreground'" @mousedown.prevent>
                      <IconDotsFilled aria-hidden="true" />
                    </Button>
                  </PopoverTrigger>
                </ActionTooltip>
                <PopoverContent side="top" align="end" class="w-[min(19rem,calc(100vw-2rem))] rounded-xl p-2" @close-auto-focus.prevent>
                  <div class="flex flex-wrap items-center gap-x-0.5 gap-y-1.5">
                    <template v-for="(group, gi) in layout.overflow" :key="group.id">
                      <span v-if="gi" class="my-1 h-px w-full bg-border" aria-hidden="true"></span>
                      <ToolbarItemView v-for="item in group.items" :key="itemKey(item)" :item="item" :editor="editor" :compact="true" inline @link="openLink" />
                    </template>
                  </div>
                </PopoverContent>
              </Popover>
            </template>
          </template>
        </ToolbarRoot>
      </div>
    </PopoverAnchor>

    <PopoverContent side="top" class="w-[min(20rem,calc(100vw-2rem))] rounded-xl p-3" @close-auto-focus.prevent>
      <form class="flex flex-col gap-2.5" @submit.prevent="applyLink">
        <label for="link-url" class="text-sm font-medium">Link address</label>
        <input
          id="link-url"
          v-model="linkUrl"
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="example.com"
          class="h-10 rounded-lg border border-input bg-card px-3 text-[max(0.9375rem,16px)] outline-none placeholder:text-muted-foreground focus-visible:border-foreground sm:text-[0.9375rem]"
          :aria-invalid="!!linkError"
          aria-describedby="link-hint"
          @keydown.esc="linkOpen = false"
        />
        <p id="link-hint" class="text-sm" :class="linkError ? 'text-destructive' : 'text-muted-foreground'" :role="linkError ? 'alert' : undefined">
          {{ linkError || (linkTarget ? 'Applies to the selected text.' : 'Select some text first.') }}
        </p>
        <div class="flex items-center gap-2">
          <Button v-if="editor?.isActive('link')" type="button" variant="ghost" size="sm" @click="followLink"><IconExternalLinkFilled aria-hidden="true" />Open</Button>
          <Button v-if="editor?.isActive('link')" type="button" variant="ghost" size="sm" class="hover:bg-destructive/10 hover:text-destructive" @click="removeLink"><IconLinkOff aria-hidden="true" />Remove</Button>
          <Button type="submit" size="sm" class="ml-auto" :disabled="!linkTarget">Apply</Button>
        </div>
      </form>
    </PopoverContent>
  </Popover>
</template>
