import { ref } from 'vue'
import { LIMITS, type Note, type NoteColor, type NoteSummary } from '@shared/note'
import { ApiClientError, notesApi } from '@/lib/api-client'
import { useToast } from './useToast'

export type ListStatus = 'loading' | 'ready' | 'error'

const byPinnedThenRecent = (a: NoteSummary, b: NoteSummary) =>
  Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt || b.id.localeCompare(a.id)

const toSummary = (n: Note): NoteSummary => ({
  id: n.id,
  title: n.title,
  isPinned: n.isPinned,
  color: n.color,
  icon: n.icon,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
  preview: n.contentText.slice(0, LIMITS.previewMax),
})

export function useNotesList() {
  const toast = useToast()
  const notes = ref<NoteSummary[]>([])
  const status = ref<ListStatus>('loading')
  const refreshing = ref(false)
  const errorMessage = ref('')

  let controller: AbortController | undefined
  let latest = 0

  async function load(query?: string) {
    controller?.abort()
    controller = new AbortController()
    const mine = ++latest
    if (status.value === 'ready') refreshing.value = true
    else status.value = 'loading'
    try {
      const data = await notesApi.list(query, controller.signal)
      if (mine !== latest) return
      notes.value = data
      status.value = 'ready'
    } catch (error) {
      if (mine !== latest || (error instanceof ApiClientError && error.code === 'ABORTED')) return
      errorMessage.value = error instanceof ApiClientError ? error.message : 'Could not load your notes.'
      status.value = 'error'
    } finally {
      if (mine === latest) refreshing.value = false
    }
  }

  /** Inserts or refreshes a note that was saved elsewhere on the page, keeping the list order. */
  function upsert(note: Note) {
    const next = toSummary(note)
    const exists = notes.value.some((n) => n.id === next.id)
    const merged = exists ? notes.value.map((n) => (n.id === next.id ? next : n)) : [next, ...notes.value]
    notes.value = merged.sort(byPinnedThenRecent)
    status.value = 'ready'
  }

  function dropLocal(id: string) {
    notes.value = notes.value.filter((n) => n.id !== id)
  }

  async function setPinned(note: NoteSummary, pinned: boolean) {
    const apply = (value: boolean) =>
      (notes.value = notes.value.map((n) => (n.id === note.id ? { ...n, isPinned: value } : n)).sort(byPinnedThenRecent))
    apply(pinned)
    try {
      await notesApi.update(note.id, { isPinned: pinned })
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'NOT_FOUND') {
        notes.value = notes.value.filter((n) => n.id !== note.id)
        return
      }
      apply(!pinned)
      toast.error(pinned ? 'Could not pin the note.' : 'Could not unpin the note.')
    }
  }

  async function setColor(note: NoteSummary, color: NoteColor) {
    const previous = note.color
    const apply = (value: NoteColor) => (notes.value = notes.value.map((n) => (n.id === note.id ? { ...n, color: value } : n)))
    apply(color)
    try {
      await notesApi.update(note.id, { color })
    } catch {
      apply(previous)
      toast.error('Could not change the colour.')
    }
  }

  /** Resolves true when the note is gone (including when it was already gone). */
  async function remove(note: NoteSummary): Promise<boolean> {
    try {
      await notesApi.remove(note.id)
    } catch (error) {
      if (!(error instanceof ApiClientError && error.code === 'NOT_FOUND')) {
        toast.error(error instanceof ApiClientError ? error.message : 'Could not delete the note.')
        return false
      }
    }
    notes.value = notes.value.filter((n) => n.id !== note.id)
    return true
  }

  return { notes, status, refreshing, errorMessage, load, upsert, dropLocal, setPinned, setColor, remove }
}
