import type { Component } from 'vue'
import { Extension, type Editor, type Range } from '@tiptap/core'
import Suggestion from '@tiptap/suggestion'
import { reactive } from 'vue'
import {
  IconFileCodeFilled,
  IconH1,
  IconH2,
  IconH3,
  IconListCheckFilled,
  IconListFilled,
  IconListNumbers,
  IconMinus,
  IconPilcrow,
  IconQuoteFilled,
} from '@tabler/icons-vue'

export interface SlashItem {
  id: string
  title: string
  hint: string
  keywords: string
  icon: Component
  run: (editor: Editor, range: Range) => void
}

const block = (id: string, title: string, hint: string, keywords: string, icon: Component, apply: (chain: ReturnType<Editor['chain']>) => { run: () => boolean }): SlashItem => ({
  id,
  title,
  hint,
  keywords,
  icon,
  run: (editor, range) => void apply(editor.chain().focus().deleteRange(range)).run(),
})

export const SLASH_ITEMS: SlashItem[] = [
  block('text', 'Text', 'Plain paragraph', 'paragraph plain body', IconPilcrow, (c) => c.setParagraph()),
  block('h1', 'Heading 1', 'Big section title', 'title h1 heading large', IconH1, (c) => c.setHeading({ level: 1 })),
  block('h2', 'Heading 2', 'Medium section title', 'h2 heading subtitle', IconH2, (c) => c.setHeading({ level: 2 })),
  block('h3', 'Heading 3', 'Small section title', 'h3 heading small', IconH3, (c) => c.setHeading({ level: 3 })),
  block('bullets', 'Bulleted list', 'A simple list', 'bullet unordered list ul', IconListFilled, (c) => c.toggleBulletList()),
  block('numbers', 'Numbered list', 'Steps in order', 'number ordered list ol', IconListNumbers, (c) => c.toggleOrderedList()),
  block('todo', 'Checklist', 'Tick things off', 'todo task check checklist', IconListCheckFilled, (c) => c.toggleTaskList()),
  block('quote', 'Quote', 'Call out a passage', 'blockquote quote cite', IconQuoteFilled, (c) => c.toggleBlockquote()),
  block('code', 'Code block', 'Monospaced snippet', 'code snippet pre', IconFileCodeFilled, (c) => c.toggleCodeBlock()),
  block('divider', 'Divider', 'A horizontal line', 'rule hr line separator', IconMinus, (c) => c.setHorizontalRule()),
]

export interface SlashState {
  open: boolean
  items: SlashItem[]
  index: number
  rect: (() => DOMRect | null) | null
  choose: (item: SlashItem) => void
  setIndex: (index: number) => void
}

export const createSlashState = () => {
  const state: SlashState = reactive({ open: false, items: [], index: 0, rect: null, choose: () => undefined, setIndex: (i: number) => void (state.index = i) })
  return state
}

/** Typing "/" opens a command menu. The popup is drawn by SlashMenu.vue from this state. */
export const slashExtension = (state: SlashState) =>
  Extension.create({
    name: 'slashCommand',
    addProseMirrorPlugins() {
      return [
        Suggestion<SlashItem, SlashItem>({
          editor: this.editor,
          char: '/',
          allowSpaces: false,
          items: ({ query }) => {
            const q = query.trim().toLowerCase()
            return q ? SLASH_ITEMS.filter((i) => `${i.title} ${i.keywords}`.toLowerCase().includes(q)) : SLASH_ITEMS
          },
          command: ({ editor, range, props }) => props.run(editor, range),
          render: () => {
            const sync = (props: { items: SlashItem[]; clientRect?: (() => DOMRect | null) | null; command: (item: SlashItem) => void }) => {
              state.items = props.items
              state.index = Math.min(state.index, Math.max(0, props.items.length - 1))
              state.rect = props.clientRect ?? null
              state.choose = (item) => props.command(item)
              state.open = props.items.length > 0
            }
            return {
              onStart: (props) => {
                state.index = 0
                sync(props)
              },
              onUpdate: (props) => sync(props),
              onKeyDown: ({ event }) => {
                if (!state.open) return false
                const count = state.items.length
                if (event.key === 'ArrowDown') state.index = (state.index + 1) % count
                else if (event.key === 'ArrowUp') state.index = (state.index - 1 + count) % count
                else if (event.key === 'Enter' || event.key === 'Tab') {
                  const item = state.items[state.index]
                  if (item) state.choose(item)
                } else if (event.key === 'Escape') state.open = false
                else return false
                return true
              },
              onExit: () => {
                state.open = false
              },
            }
          },
        }),
      ]
    },
  })
