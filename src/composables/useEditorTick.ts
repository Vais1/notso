import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'

/** A counter that changes on every editor transaction, so toolbar state recomputes exactly when the document or selection does. */
export function useEditorTick(editor: Ref<Editor | undefined>): Ref<number> {
  const tick = ref(0)
  const bump = () => void tick.value++
  let current: Editor | undefined
  watch(
    editor,
    (next) => {
      current?.off('transaction', bump)
      current = next
      current?.on('transaction', bump)
      bump()
    },
    { immediate: true },
  )
  onBeforeUnmount(() => current?.off('transaction', bump))
  return tick
}
