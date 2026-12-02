import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { isSafeHref } from '@shared/doc'
import { slashExtension, type SlashState } from './slash'

/** One list of extensions for the editor and for tests, so the schema cannot drift from the server allowlist. */
export interface EditorOptions {
  placeholder?: string
  slash?: SlashState
}

export const editorExtensions = (options: EditorOptions = {}) => [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    trailingNode: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto', 'tel'], isAllowedUri: (url) => isSafeHref(url) },
  }),
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TextStyle,
  Color,
  TaskList,
  TaskItem.configure({ nested: true }),
  Placeholder.configure({ placeholder: options.placeholder ?? 'Start writing…' }),
  ...(options.slash ? [slashExtension(options.slash)] : []),
]
