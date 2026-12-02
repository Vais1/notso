<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import type { TipTapDoc } from '@shared/doc'
import { LIMITS } from '@shared/note'
import Collapse from '@/components/ui/Collapse.vue'
import { editorExtensions } from '@/lib/editor/extensions'
import { createSlashState } from '@/lib/editor/slash'
import { cn } from '@/lib/utils'
import BubbleToolbar from './BubbleToolbar.vue'
import EditorToolbar from './EditorToolbar.vue'
import SlashMenu from './SlashMenu.vue'

const props = withDefaults(
  defineProps<{ title: string; content: TipTapDoc; autofocus: 'title' | 'body' | 'none'; variant: 'sheet' | 'composer'; collapsed?: boolean; toolbarPosition?: 'top' | 'bottom' }>(),
  { collapsed: false, toolbarPosition: 'bottom' },
)
const emit = defineEmits<{ title: [value: string]; content: [doc: TipTapDoc]; save: [] }>()

const titleValue = ref(props.title)
const titleEl = ref<HTMLTextAreaElement>()
const toolbar = ref<InstanceType<typeof EditorToolbar>>()
const slash = createSlashState()

const editor = useEditor({
  extensions: editorExtensions({ placeholder: 'Write something, or type / for commands', slash }),
  content: props.content,
  editorProps: {
    attributes: { class: 'note-prose pb-4', 'aria-label': 'Note content', 'aria-multiline': 'true' },
    handleKeyDown: (_view, event) => {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        toolbar.value?.openLink()
        return true
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault()
        emit('save')
        return true
      }
      return false
    },
  },
  onUpdate: ({ editor: e }) => emit('content', e.getJSON() as TipTapDoc),
})

function fitTitle() {
  const el = titleEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function onTitleInput() {
  fitTitle()
  emit('title', titleValue.value)
}

function onTitleEnter(event: KeyboardEvent) {
  if (event.isComposing) return
  event.preventDefault()
  editor.value?.commands.focus('start')
}

onMounted(() => {
  fitTitle()
  if (props.autofocus === 'title') titleEl.value?.focus()
})
watch(editor, (e) => e && props.autofocus === 'body' && e.commands.focus('end'), { immediate: true })

defineExpose({
  /** Replaces what is on screen without triggering a save: for server copies and for resetting the composer. */
  replace(next: { title: string; content: TipTapDoc }) {
    titleValue.value = next.title
    editor.value?.commands.setContent(next.content, { emitUpdate: false })
    void nextTick(fitTitle)
  },
  focusBody: () => editor.value?.commands.focus('end'),
})
</script>

<template>
  <div
    class="relative flex min-h-0 flex-1 flex-col"
    :class="collapsed && 'note-collapsed'"
    :style="{ '--body-min': collapsed ? '3.5rem' : variant === 'sheet' ? '45dvh' : '8rem', '--body-pt': collapsed ? '0.875rem' : '0rem' }"
  >
    <div
      class="min-h-0 flex-1 cursor-text overflow-y-auto overscroll-contain px-5 sm:px-7"
      :class="cn(variant === 'composer' && 'max-h-[min(24rem,48dvh)]')"
      @click.self="editor?.commands.focus('end')"
    >
      <Collapse :open="!collapsed">
        <textarea
          ref="titleEl"
          v-model="titleValue"
          rows="1"
          :maxlength="LIMITS.titleMax"
          aria-label="Note title"
          placeholder="Title"
          class="block w-full resize-none overflow-hidden bg-transparent font-display leading-[1.15] font-medium tracking-[-0.025em] outline-none placeholder:text-foreground/30"
          :class="variant === 'sheet' ? 'mt-2 mb-3 text-[2rem] sm:text-[2.5rem]' : 'mb-1 text-[1.375rem]'"
          @input="onTitleInput"
          @keydown.enter="onTitleEnter"
        ></textarea>
      </Collapse>
      <div v-if="toolbarPosition === 'top'" class="sticky top-0 z-10 -mx-2 mb-3 bg-(--note-bg) px-2 py-1.5">
        <EditorToolbar ref="toolbar" :editor="editor" />
      </div>
      <div :inert="collapsed || undefined"><EditorContent :editor="editor" /></div>
    </div>
    <Collapse v-if="toolbarPosition === 'bottom'" :open="!collapsed">
      <div class="px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        <EditorToolbar ref="toolbar" :editor="editor" />
      </div>
    </Collapse>
    <SlashMenu :state="slash" />
    <BubbleMenu
      v-if="editor"
      :editor="editor"
      class="z-30"
      :options="{ placement: 'top', offset: 10, shift: { padding: 8 }, flip: { padding: { top: toolbarPosition === 'top' ? 76 : 12, bottom: 12 } } }"
      :should-show="({ editor: e, state }) => !collapsed && !state.selection.empty && e.isEditable && !e.isActive('codeBlock') && e.view.hasFocus()"
    >
      <BubbleToolbar :editor="editor" />
    </BubbleMenu>
  </div>
</template>
