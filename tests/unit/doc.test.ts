// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { getSchema } from '@tiptap/core'
import { Editor } from '@tiptap/core'
import { ALLOWED_MARKS, ALLOWED_NODES, extractPlainText, validateDoc, type TipTapDoc } from '@shared/doc'
import { editorExtensions } from '@/lib/editor/extensions'

const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

describe('extractPlainText', () => {
  it('joins blocks with single spaces and collapses whitespace', () => {
    const doc: TipTapDoc = { type: 'doc', content: [para('Hello   world'), para('Second')] }
    expect(extractPlainText(doc)).toBe('Hello world Second')
  })

  it('reads nested lists, task items, quotes and hard breaks', () => {
    const doc: TipTapDoc = {
      type: 'doc',
      content: [
        { type: 'bulletList', content: [{ type: 'listItem', content: [para('one')] }, { type: 'listItem', content: [para('two')] }] },
        { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [para('done')] }] },
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }, { type: 'hardBreak' }, { type: 'text', text: 'b' }] }] },
      ],
    }
    expect(extractPlainText(doc)).toBe('one two done a b')
  })

  it('returns empty text for an empty document and respects the length cap', () => {
    expect(extractPlainText({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe('')
    expect(extractPlainText({ type: 'doc', content: [para('x'.repeat(500))] }, 100)).toHaveLength(100)
  })
})

describe('validateDoc', () => {
  it('accepts a document with every supported feature', () => {
    const marked = (marks: { type: string; attrs?: Record<string, unknown> }[]) => ({
      type: 'paragraph',
      attrs: { textAlign: 'center' },
      content: [{ type: 'text', text: 'x', marks }],
    })
    const doc: TipTapDoc = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2, textAlign: null }, content: [{ type: 'text', text: 'h' }] },
        marked([{ type: 'bold' }, { type: 'italic' }, { type: 'underline' }, { type: 'strike' }, { type: 'code' }]),
        marked([{ type: 'link', attrs: { href: 'https://a.dev', target: '_blank', rel: 'noopener', class: null } }]),
        marked([{ type: 'highlight', attrs: { color: 'var(--hl-yellow)' } }, { type: 'textStyle', attrs: { color: 'rgb(1, 2, 3)' } }]),
        { type: 'orderedList', attrs: { start: 1, type: null }, content: [{ type: 'listItem', content: [para('a')] }] },
        { type: 'codeBlock', attrs: { language: null }, content: [{ type: 'text', text: 'x' }] },
        { type: 'horizontalRule' },
      ],
    }
    expect(validateDoc(doc)).toBeNull()
  })

  it.each([
    ['script link', { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }] }],
    ['css injection in colour', { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'highlight', attrs: { color: 'red; background: url(x)' } }] }] }] }],
    ['url() as colour', { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'textStyle', attrs: { color: 'url(http://x)' } }] }] }] }],
    ['heading level 9', { type: 'doc', content: [{ type: 'heading', attrs: { level: 9 } }] }],
    ['unknown node', { type: 'doc', content: [{ type: 'iframe' }] }],
    ['marks on a block', { type: 'doc', content: [{ type: 'paragraph', marks: [{ type: 'bold' }] }] }],
    ['text on a block', { type: 'doc', content: [{ type: 'paragraph', text: 'x' }] }],
    ['null', null],
  ])('rejects %s', (_label, value) => {
    expect(validateDoc(value)).not.toBeNull()
  })

  it('rejects documents that are too deep or too wide', () => {
    let deep: unknown = { type: 'paragraph' }
    for (let i = 0; i < 30; i++) deep = { type: 'blockquote', content: [deep] }
    expect(validateDoc({ type: 'doc', content: [deep] })).toMatch(/deeply/)
    const wide = { type: 'doc', content: Array.from({ length: 20_001 }, () => ({ type: 'paragraph' })) }
    expect(validateDoc(wide)).toMatch(/too many/)
  })
})

describe('editor schema and server allowlist agree', () => {
  it('every node and mark the editor can emit is allowed by the server', () => {
    const schema = getSchema(editorExtensions())
    for (const name of Object.keys(schema.nodes)) expect(ALLOWED_NODES, `node ${name}`).toHaveProperty(name)
    for (const name of Object.keys(schema.marks)) expect(ALLOWED_MARKS, `mark ${name}`).toHaveProperty(name)
  })

  it('documents produced by real editor commands pass validation', () => {
    const editor = new Editor({ extensions: editorExtensions(), content: '<p>hello world</p>' })
    const run = (fn: (e: Editor) => void) => {
      editor.commands.selectAll()
      fn(editor)
      expect(validateDoc(editor.getJSON()), JSON.stringify(editor.getJSON())).toBeNull()
    }
    run((e) => e.chain().toggleBold().toggleItalic().toggleUnderline().toggleStrike().toggleCode().run())
    run((e) => e.chain().unsetAllMarks().setHighlight({ color: 'var(--hl-green)' }).setColor('var(--ink-red)').run())
    run((e) => e.chain().unsetAllMarks().setLink({ href: 'https://example.com' }).run())
    run((e) => e.chain().unsetLink().setTextAlign('right').toggleHeading({ level: 3 }).run())
    run((e) => e.chain().setParagraph().toggleOrderedList().run())
    run((e) => e.chain().toggleOrderedList().toggleTaskList().run())
    run((e) => e.chain().toggleTaskList().toggleBlockquote().run())
    run((e) => e.chain().toggleBlockquote().toggleCodeBlock().run())
    run((e) => e.chain().toggleCodeBlock().setHorizontalRule().run())
    editor.destroy()
  })

  it('normalises hostile pasted HTML into something the server accepts', () => {
    const editor = new Editor({
      extensions: editorExtensions(),
      content:
        '<p><a href="javascript:alert(1)">bad</a> <a href="ftp://x.dev">ftp</a> <span style="color: rgb(10, 20, 30)">ok</span> <script>x</script><iframe src="x"></iframe></p>',
    })
    expect(validateDoc(editor.getJSON())).toBeNull()
    expect(JSON.stringify(editor.getJSON())).not.toContain('javascript:')
    editor.destroy()
  })
})

describe('sample notes', () => {
  it('are all valid documents the server will accept', async () => {
    const { SAMPLE_NOTES } = await import('@/lib/sample-notes')
    expect(SAMPLE_NOTES.length).toBeGreaterThan(5)
    for (const note of SAMPLE_NOTES) {
      expect(validateDoc(note.content), note.title).toBeNull()
      expect(note.title!.length).toBeLessThanOrEqual(120)
    }
  })
})
