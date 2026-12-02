<script setup lang="ts">
import { computed, nextTick, ref, toRef } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { IconCheckFilled, IconHighlightFilled, IconLinkFilled, IconLinkOff } from '@tabler/icons-vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { useEditorTick } from '@/composables/useEditorTick'
import { toHref } from '@/lib/editor/link'
import { actionById, shortcutLabel } from '@/lib/editor/toolbar'
import { cn } from '@/lib/utils'

const props = defineProps<{ editor: Editor }>()
const tick = useEditorTick(toRef(props, 'editor'))

const ids = ['bold', 'italic', 'underline', 'strike', 'code', 'h2'] as const
const actions = ids.map((id) => actionById(id)!).filter(Boolean)
const on = 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'

const highlighted = computed(() => (void tick.value, props.editor.isActive('highlight')))
const linked = computed(() => (void tick.value, props.editor.isActive('link')))
const active = (id: string) => (void tick.value, actionById(id)?.isActive(props.editor) ?? false)

const linkMode = ref(false)
const href = ref('')
const error = ref(false)
const input = ref<HTMLInputElement>()

function startLink() {
  href.value = (props.editor.getAttributes('link').href as string | undefined) ?? ''
  error.value = false
  linkMode.value = true
  void nextTick(() => input.value?.focus())
}
function applyLink() {
  const target = toHref(href.value)
  if (!target) {
    error.value = !!href.value.trim()
    if (!href.value.trim()) removeLink()
    return
  }
  props.editor.chain().focus().extendMarkRange('link').setLink({ href: target }).run()
  linkMode.value = false
}
function removeLink() {
  props.editor.chain().focus().extendMarkRange('link').unsetLink().run()
  linkMode.value = false
}
function closeLink() {
  linkMode.value = false
  props.editor.commands.focus()
}
</script>

<template>
  <div class="flex items-center gap-0.5 rounded-xl bg-popover p-1 shadow-floating animate-in fade-in-0 zoom-in-95" role="toolbar" aria-label="Format selection" @mousedown="(e) => !(e.target as HTMLElement).closest('input') && e.preventDefault()">
    <template v-if="!linkMode">
      <ActionTooltip v-for="a in actions" :key="a.id" :label="a.label" :hint="shortcutLabel(a.shortcut)" side="top">
        <Button variant="ghost" size="icon-sm" :aria-label="a.label" :aria-pressed="active(a.id)" :class="cn(active(a.id) && on)" @click="a.run(editor)">
          <component :is="a.icon" aria-hidden="true" />
        </Button>
      </ActionTooltip>
      <span class="mx-0.5 h-4 w-px bg-border" aria-hidden="true"></span>
      <ActionTooltip label="Highlight" side="top">
        <Button variant="ghost" size="icon-sm" aria-label="Highlight" :aria-pressed="highlighted" :class="cn(highlighted && on)" @click="editor.chain().focus().toggleHighlight({ color: 'var(--hl-yellow)' }).run()">
          <IconHighlightFilled aria-hidden="true" />
        </Button>
      </ActionTooltip>
      <ActionTooltip label="Link" hint="Ctrl K" side="top">
        <Button variant="ghost" size="icon-sm" aria-label="Link" :aria-pressed="linked" :class="cn(linked && on)" @click="startLink">
          <IconLinkFilled aria-hidden="true" />
        </Button>
      </ActionTooltip>
    </template>
    <form v-else class="flex items-center gap-1 pl-1.5" @submit.prevent="applyLink">
      <input
        ref="input"
        v-model="href"
        type="text"
        inputmode="url"
        autocomplete="off"
        spellcheck="false"
        placeholder="Paste or type a link"
        aria-label="Link address"
        class="h-8 w-52 bg-transparent text-[max(0.875rem,16px)] outline-none placeholder:text-muted-foreground sm:text-[0.875rem]"
        :aria-invalid="error"
        @keydown.esc.stop.prevent="closeLink"
      />
      <Button type="submit" variant="ghost" size="icon-sm" aria-label="Apply link" class="text-brand"><IconCheckFilled aria-hidden="true" /></Button>
      <Button v-if="linked" type="button" variant="ghost" size="icon-sm" aria-label="Remove link" class="hover:text-destructive" @click="removeLink"><IconLinkOff aria-hidden="true" /></Button>
      <span v-if="error" class="pr-2 text-xs text-destructive" role="alert">Not a valid link</span>
    </form>
  </div>
</template>
