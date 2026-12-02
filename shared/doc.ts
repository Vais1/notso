export interface TipTapMark {
  type: string
  attrs?: Record<string, unknown>
}

export interface TipTapNode {
  type: string
  attrs?: Record<string, unknown>
  content?: TipTapNode[]
  marks?: TipTapMark[]
  text?: string
}

export interface TipTapDoc extends TipTapNode {
  type: 'doc'
}

export const EMPTY_DOC: TipTapDoc = { type: 'doc', content: [{ type: 'paragraph' }] }

const MAX_DEPTH = 24
const MAX_NODES = 20_000
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|var)\([0-9a-z.,%\s/()#+-]{1,100}\)|[a-z]{3,30})$/i
const SAFE_HREF = /^(https?:\/\/|mailto:|tel:)[^\s<>"]{1,2000}$/i

export const isSafeHref = (href: string) => SAFE_HREF.test(href)

type AttrRule = (value: unknown) => boolean
const str = (max: number): AttrRule => (v) => v === null || (typeof v === 'string' && v.length <= max)
const oneOf = (...values: unknown[]): AttrRule => (v) => values.includes(v)

const ALIGN: AttrRule = oneOf(null, 'left', 'center', 'right', 'justify')

/** Node and mark names the editor may emit, with a rule per attribute. Unknown names or attributes are rejected. */
export const ALLOWED_NODES: Record<string, Record<string, AttrRule>> = {
  doc: {},
  text: {},
  paragraph: { textAlign: ALIGN },
  heading: { level: oneOf(1, 2, 3), textAlign: ALIGN },
  bulletList: {},
  orderedList: { start: (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e9, type: str(10) },
  listItem: {},
  taskList: {},
  taskItem: { checked: (v) => typeof v === 'boolean' },
  blockquote: {},
  codeBlock: { language: str(30) },
  hardBreak: {},
  horizontalRule: {},
}

export const ALLOWED_MARKS: Record<string, Record<string, AttrRule>> = {
  bold: {},
  italic: {},
  strike: {},
  underline: {},
  code: {},
  link: {
    href: (v) => typeof v === 'string' && isSafeHref(v),
    target: str(20),
    rel: str(100),
    class: str(100),
    title: str(200),
  },
  highlight: { color: (v) => v === null || (typeof v === 'string' && COLOR.test(v)) },
  textStyle: { color: (v) => v === null || (typeof v === 'string' && COLOR.test(v)) },
}

function attrsValid(attrs: unknown, rules: Record<string, AttrRule>): boolean {
  if (attrs === undefined) return true
  if (typeof attrs !== 'object' || attrs === null || Array.isArray(attrs)) return false
  return Object.entries(attrs).every(([key, value]) => {
    const rule = rules[key]
    return rule !== undefined && rule(value)
  })
}

/** Returns a human-readable reason when `value` is not a safe TipTap document, otherwise null. */
export function validateDoc(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || (value as TipTapNode).type !== 'doc') {
    return 'Content must be a document.'
  }
  let count = 0
  const walk = (node: unknown, depth: number): string | null => {
    if (depth > MAX_DEPTH) return 'Content is nested too deeply.'
    if (++count > MAX_NODES) return 'Content has too many elements.'
    if (typeof node !== 'object' || node === null || Array.isArray(node)) return 'Content contains an invalid element.'
    const n = node as TipTapNode
    const rules = typeof n.type === 'string' ? ALLOWED_NODES[n.type] : undefined
    if (!rules) return `Unsupported element: ${String(n.type).slice(0, 30)}.`
    if (!attrsValid(n.attrs, rules)) return `Invalid attributes on ${n.type}.`
    if (n.text !== undefined && (n.type !== 'text' || typeof n.text !== 'string')) return 'Invalid text.'
    if (n.marks !== undefined) {
      if (!Array.isArray(n.marks) || n.type !== 'text') return 'Invalid marks.'
      for (const mark of n.marks) {
        const markRules = typeof mark?.type === 'string' ? ALLOWED_MARKS[mark.type] : undefined
        if (!markRules || !attrsValid(mark.attrs, markRules)) return 'Unsupported formatting.'
      }
    }
    if (n.content !== undefined) {
      if (!Array.isArray(n.content)) return 'Invalid content.'
      for (const child of n.content) {
        const problem = walk(child, depth + 1)
        if (problem) return problem
      }
    }
    return null
  }
  return walk(value, 0)
}

const BLOCK_BREAK = new Set(['paragraph', 'heading', 'listItem', 'taskItem', 'blockquote', 'codeBlock', 'horizontalRule'])

/** Flattens a document to searchable plain text. Blocks are separated by a single space. */
export function extractPlainText(doc: TipTapNode, maxLength = 100_000): string {
  const parts: string[] = []
  let length = 0
  const walk = (node: TipTapNode) => {
    if (length >= maxLength) return
    if (node.type === 'text' && node.text) {
      parts.push(node.text)
      length += node.text.length
    } else if (node.type === 'hardBreak') {
      parts.push(' ')
    }
    node.content?.forEach(walk)
    if (BLOCK_BREAK.has(node.type)) parts.push(' ')
  }
  walk(doc)
  return parts.join('').replace(/\s+/g, ' ').trim().slice(0, maxLength)
}
