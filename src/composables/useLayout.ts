import { computed, nextTick, ref, watch } from 'vue'
import { LAYOUT_IDS, type LayoutId } from '@/lib/layouts'

const KEY = 'notso-layout'
const read = (): LayoutId => {
  try {
    const stored = localStorage.getItem(KEY)
    return LAYOUT_IDS.includes(stored as LayoutId) ? (stored as LayoutId) : 'split'
  } catch {
    return 'split'
  }
}

const layout = ref<LayoutId>(read())
const wide = ref(window.matchMedia('(min-width: 1024px)').matches)
window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => (wide.value = e.matches))
/** True while notes are morphing between layouts: each note then carries its own transition name. */
const morphing = ref(false)

watch(layout, (value) => {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // The choice then lasts for this session only.
  }
})

type TransitionDocument = Document & { startViewTransition?: (update: () => Promise<void> | void) => { finished: Promise<void> } }

/** Every note glides from its old spot and shape into the new layout. Browsers without View Transitions just switch. */
async function setLayout(next: LayoutId) {
  if (next === layout.value) return
  const doc = document as TransitionDocument
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    layout.value = next
    return
  }
  morphing.value = true
  await nextTick()
  const transition = doc.startViewTransition(async () => {
    layout.value = next
    await nextTick()
    await nextTick()
  })
  void transition.finished.finally(() => (morphing.value = false))
}

/** The chosen layout, with Split falling back to Cards where there is no room for two panes. */
export const useLayout = () => ({
  layout,
  setLayout,
  morphing,
  effective: computed<LayoutId>(() => (layout.value === 'split' && !wide.value ? 'cards' : layout.value)),
})
