import type { TipTapDoc, TipTapNode } from '@shared/doc'
import type { CreateNoteInput } from '@shared/note'

const text = (value: string, marks?: TipTapNode['marks']): TipTapNode => ({ type: 'text', text: value, ...(marks ? { marks } : {}) })
const bold = (value: string) => text(value, [{ type: 'bold' }])
const code = (value: string) => text(value, [{ type: 'code' }])
const p = (...content: (TipTapNode | string)[]): TipTapNode => ({ type: 'paragraph', content: content.map((c) => (typeof c === 'string' ? text(c) : c)) })
const h = (level: 1 | 2 | 3, value: string): TipTapNode => ({ type: 'heading', attrs: { level }, content: [text(value)] })
const li = (...content: (TipTapNode | string)[]): TipTapNode => ({ type: 'listItem', content: [p(...content)] })
const ul = (...items: string[]): TipTapNode => ({ type: 'bulletList', content: items.map((i) => li(i)) })
const ol = (...items: string[]): TipTapNode => ({ type: 'orderedList', attrs: { start: 1 }, content: items.map((i) => li(i)) })
const tasks = (...items: [string, boolean][]): TipTapNode => ({
  type: 'taskList',
  content: items.map(([label, checked]) => ({ type: 'taskItem', attrs: { checked }, content: [p(label)] })),
})
const quote = (value: string): TipTapNode => ({ type: 'blockquote', content: [p(value)] })
const doc = (...content: TipTapNode[]): TipTapDoc => ({ type: 'doc', content })

/** Example notes for trying the app. Listed oldest first, so the last one is created last and shows first. */
export const SAMPLE_NOTES: CreateNoteInput[] = [
  {
    title: 'Reading list',
    icon: 'book',
    color: 'purple',
    content: doc(
      ul('Designing Data-Intensive Applications', 'The Pragmatic Programmer', 'A Philosophy of Software Design', 'Refactoring UI'),
      p('Currently on chapter 4, ', bold('encoding and evolution'), '.'),
    ),
  },
  {
    title: 'Weekend trip to Lisbon',
    icon: 'plane',
    color: 'teal',
    content: doc(
      h(3, 'Packing'),
      tasks(['Passport and charger', true], ['Rain jacket', true], ['Comfortable walking shoes', false], ['Offline maps', false]),
      p('Train from the airport is quicker than a taxi. Pastéis de Belém before ten, to beat the queue.'),
    ),
  },
  {
    title: 'Groceries',
    icon: 'cart',
    color: 'green',
    content: doc(tasks(['Oat milk', true], ['Lemons', false], ['Coffee beans', false], ['Fresh basil', false], ['Sourdough', true])),
  },
  {
    title: 'Meeting notes: design sync',
    icon: 'briefcase',
    color: 'blue',
    content: doc(
      h(3, 'Decisions'),
      ol('Ship the first version on Friday.', 'Keep one accent colour across themes.', 'Review accessibility before launch.'),
      quote('Make it feel quiet and fast.'),
      p('Follow up with the team on Friday.'),
    ),
  },
  {
    title: 'Pasta night',
    icon: 'soup',
    color: 'pink',
    content: doc(
      p(bold('Aglio e olio'), ' for two:'),
      ul('200 g spaghetti', '4 cloves of garlic, sliced thin', 'Olive oil, chilli flakes, parsley'),
      p('Salt the water well, and save a cup of it to loosen the sauce.'),
    ),
  },
  {
    title: 'Debounce, in one line',
    icon: 'bolt',
    color: 'yellow',
    content: doc(
      p('Wait until typing pauses before saving, so every keystroke does not hit the server.'),
      { type: 'codeBlock', attrs: { language: 'ts' }, content: [text('const save = useDebounceFn(persist, 800)')] },
      p('Call ', code('flush()'), ' when the note closes.'),
    ),
  },
  {
    title: 'Ideas worth keeping',
    icon: 'bulb',
    color: 'default',
    isPinned: true,
    content: doc(
      h(2, 'Side projects'),
      ul('A habit tracker that works offline', 'A tiny reader mode for long articles', 'Daily prompts for a gratitude journal'),
      p('Pick one, and ', bold('ship it in a weekend'), '.'),
    ),
  },
  {
    title: 'Welcome to notso',
    icon: 'star',
    color: 'yellow',
    isPinned: true,
    content: doc(
      p('A calm place for quick notes. Try these:'),
      ul('Press N to start a note, and Esc to save and close.', 'Select text for a formatting toolbar, or type / for blocks.', 'Switch layout from the top bar. Notes morph from one to the next.', 'Pin, colour and label notes with an icon from the menu.'),
      p('Everything saves as you type and stays private to this browser.'),
    ),
  },
]
