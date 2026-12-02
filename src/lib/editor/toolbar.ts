import type { Component } from 'vue'
import type { ChainedCommands, Editor } from '@tiptap/vue-3'
import {
  IconAlignCenter,
  IconAlignJustified,
  IconAlignLeft,
  IconAlignRight,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBold,
  IconLinkFilled,
  IconFileCodeFilled,
  IconClearFormatting,
  IconCode,
  IconH1,
  IconH2,
  IconH3,
  IconHighlightFilled,
  IconItalic,
  IconListFilled,
  IconListCheckFilled,
  IconQuoteFilled,
  IconListNumbers,
  IconPilcrow,
  IconStrikethrough,
  IconTextColor,
  IconUnderline,
} from '@tabler/icons-vue'

export interface Action {
  id: string
  label: string
  icon: Component
  shortcut?: string
  isActive: (editor: Editor) => boolean
  canRun: (editor: Editor) => boolean
  run: (editor: Editor) => void
}

export interface Swatch {
  id: string
  label: string
  css: string
}

export type ToolbarItem =
  | { kind: 'button'; action: Action }
  | { kind: 'menu'; id: string; label: string; options: Action[]; fallback: Action }
  | {
      kind: 'palette'
      id: string
      label: string
      icon: Component
      swatches: Swatch[]
      clearLabel: string
      current: (editor: Editor) => string | null
      canRun: (editor: Editor) => boolean
      apply: (editor: Editor, css: string | null) => void
    }
  | { kind: 'link'; label: string; icon: Component }

export interface ToolbarGroup {
  id: string
  items: ToolbarItem[]
}

function action(
  id: string,
  label: string,
  icon: Component,
  apply: (chain: ChainedCommands) => ChainedCommands,
  isActive: (editor: Editor) => boolean,
  shortcut?: string,
): Action {
  return {
    id,
    label,
    icon,
    shortcut,
    isActive,
    canRun: (editor) => apply(editor.can().chain().focus()).run(),
    run: (editor) => void apply(editor.chain().focus()).run(),
  }
}

const mark = (name: string, id: string, label: string, icon: Component, shortcut: string, toggle: (c: ChainedCommands) => ChainedCommands) =>
  action(id, label, icon, toggle, (e) => e.isActive(name), shortcut)

const paragraph = action('paragraph', 'Paragraph', IconPilcrow, (c) => c.setParagraph(), (e) => e.isActive('paragraph'), 'Mod+Alt+0')
const heading = (level: 1 | 2 | 3, icon: Component) =>
  action(`h${level}`, `Heading ${level}`, icon, (c) => c.toggleHeading({ level }), (e) => e.isActive('heading', { level }), `Mod+Alt+${level}`)

const align = (value: 'left' | 'center' | 'right' | 'justify', icon: Component, key: string) =>
  action(`align-${value}`, `Align ${value}`, icon, (c) => c.setTextAlign(value), (e) => e.isActive({ textAlign: value }), `Mod+Shift+${key}`)

export const HIGHLIGHTS: Swatch[] = ['yellow', 'green', 'blue', 'pink', 'orange'].map((name) => ({
  id: name,
  label: name[0]!.toUpperCase() + name.slice(1),
  css: `var(--hl-${name})`,
}))

export const TEXT_COLORS: Swatch[] = ['gray', 'red', 'orange', 'green', 'blue', 'purple'].map((name) => ({
  id: name,
  label: name[0]!.toUpperCase() + name.slice(1),
  css: `var(--ink-${name})`,
}))

const blockMenu: ToolbarItem = {
  kind: 'menu',
  id: 'block',
  label: 'Text style',
  options: [paragraph, heading(1, IconH1), heading(2, IconH2), heading(3, IconH3)],
  fallback: paragraph,
}

const alignMenu: ToolbarItem = {
  kind: 'menu',
  id: 'align',
  label: 'Text alignment',
  options: [
    align('left', IconAlignLeft, 'L'),
    align('center', IconAlignCenter, 'E'),
    align('right', IconAlignRight, 'R'),
    align('justify', IconAlignJustified, 'J'),
  ],
  fallback: align('left', IconAlignLeft, 'L'),
}

const button = (a: Action): ToolbarItem => ({ kind: 'button', action: a })

export const toolbarGroups: ToolbarGroup[] = [
  { id: 'block', items: [blockMenu] },
  {
    id: 'marks',
    items: [
      button(mark('bold', 'bold', 'Bold', IconBold, 'Mod+B', (c) => c.toggleBold())),
      button(mark('italic', 'italic', 'Italic', IconItalic, 'Mod+I', (c) => c.toggleItalic())),
      button(mark('underline', 'underline', 'Underline', IconUnderline, 'Mod+U', (c) => c.toggleUnderline())),
      button(mark('strike', 'strike', 'Strikethrough', IconStrikethrough, 'Mod+Shift+S', (c) => c.toggleStrike())),
    ],
  },
  {
    id: 'lists',
    items: [
      button(mark('bulletList', 'bullet-list', 'Bulleted list', IconListFilled, 'Mod+Shift+8', (c) => c.toggleBulletList())),
      button(mark('orderedList', 'ordered-list', 'Numbered list', IconListNumbers, 'Mod+Shift+7', (c) => c.toggleOrderedList())),
      button(mark('taskList', 'task-list', 'Checklist', IconListCheckFilled, 'Mod+Shift+9', (c) => c.toggleTaskList())),
    ],
  },
  {
    id: 'insert',
    items: [
      { kind: 'link', label: 'Link', icon: IconLinkFilled },
      button(mark('blockquote', 'blockquote', 'Quote', IconQuoteFilled, 'Mod+Shift+B', (c) => c.toggleBlockquote())),
      button(mark('code', 'code', 'Inline code', IconCode, 'Mod+E', (c) => c.toggleCode())),
      button(mark('codeBlock', 'code-block', 'Code block', IconFileCodeFilled, 'Mod+Alt+C', (c) => c.toggleCodeBlock())),
    ],
  },
  {
    id: 'color',
    items: [
      {
        kind: 'palette',
        id: 'highlight',
        label: 'Highlight',
        icon: IconHighlightFilled,
        swatches: HIGHLIGHTS,
        clearLabel: 'No highlight',
        current: (e) => (e.isActive('highlight') ? ((e.getAttributes('highlight').color as string | null) ?? null) : null),
        canRun: (e) => e.can().chain().focus().setHighlight({ color: HIGHLIGHTS[0]!.css }).run(),
        apply: (e, css) => void (css ? e.chain().focus().setHighlight({ color: css }).run() : e.chain().focus().unsetHighlight().run()),
      },
      {
        kind: 'palette',
        id: 'text-color',
        label: 'Text colour',
        icon: IconTextColor,
        swatches: TEXT_COLORS,
        clearLabel: 'Default colour',
        current: (e) => (e.getAttributes('textStyle').color as string | null | undefined) ?? null,
        canRun: (e) => e.can().chain().focus().setColor(TEXT_COLORS[0]!.css).run(),
        apply: (e, css) => void (css ? e.chain().focus().setColor(css).run() : e.chain().focus().unsetColor().run()),
      },
    ],
  },
  { id: 'align', items: [alignMenu] },
  {
    id: 'history',
    items: [
      button(action('undo', 'Undo', IconArrowBackUp, (c) => c.undo(), () => false, 'Mod+Z')),
      button(action('redo', 'Redo', IconArrowForwardUp, (c) => c.redo(), () => false, 'Mod+Shift+Z')),
      button(
        action('clear', 'Clear formatting', IconClearFormatting, (c) => c.clearNodes().unsetAllMarks(), () => false),
      ),
    ],
  },
]

export function actionById(id: string): Action | undefined {
  for (const group of toolbarGroups) {
    for (const item of group.items) {
      if (item.kind === 'button' && item.action.id === id) return item.action
      if (item.kind === 'menu') {
        const found = item.options.find((o) => o.id === id)
        if (found) return found
      }
    }
  }
  return undefined
}

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export function shortcutLabel(shortcut: string | undefined): string {
  if (!shortcut) return ''
  const mac = isMac()
  return shortcut
    .split('+')
    .map((key) => (key === 'Mod' ? (mac ? '⌘' : 'Ctrl') : key === 'Alt' ? (mac ? '⌥' : 'Alt') : key === 'Shift' ? (mac ? '⇧' : 'Shift') : key))
    .join(mac ? '' : '+')
}
