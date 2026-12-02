import { ref } from 'vue'
import { extractPlainText, type TipTapDoc } from '@shared/doc'
import type { Note, NoteColor, NoteIcon } from '@shared/note'
import { ApiClientError, notesApi } from '@/lib/api-client'
import { Autosave, type AutosaveSnapshot, type Draft, type SaveResult } from '@/lib/autosave'

export interface SessionOptions {
  /** An existing note. Omit to start a new one, which is only created once something is typed. */
  note?: Note
  onSaved: (note: Note) => void
  onRemoved?: (id: string) => void
}

export type NoteSession = ReturnType<typeof useNoteSession>

const failure = (error: unknown): SaveResult => {
  if (error instanceof ApiClientError) {
    if (error.code === 'CONFLICT' && error.current) return { ok: false, kind: 'conflict', current: error.current }
    if (error.code === 'NOT_FOUND') return { ok: false, kind: 'error', message: 'This note no longer exists' }
    if (error.code === 'LIMIT_REACHED') return { ok: false, kind: 'error', message: 'Note limit reached' }
    return { ok: false, kind: 'error', message: error.code === 'NETWORK' ? 'Offline. Not saved' : 'Couldn’t save' }
  }
  return { ok: false, kind: 'error', message: 'Couldn’t save' }
}

/** One note being written. A brand new note is created on the first save, then every save is a versioned update. */
export function useNoteSession(options: SessionOptions) {
  const id = ref<string | undefined>(options.note?.id)
  const color = ref<NoteColor>(options.note?.color ?? 'default')
  const isPinned = ref(options.note?.isPinned ?? false)
  const icon = ref<NoteIcon>(options.note?.icon ?? 'none')
  const snapshot = ref<AutosaveSnapshot>({ status: 'saved', message: '', conflict: null, savedAt: null })

  let title = options.note?.title ?? ''
  let contentBlank = (options.note?.contentText ?? '') === ''

  async function save(draft: Draft, baseVersion: number): Promise<SaveResult> {
    try {
      if (!id.value) {
        const created = await notesApi.create({ ...draft, color: color.value, isPinned: isPinned.value, icon: icon.value })
        id.value = created.id
        let latest = created
        if (created.color !== color.value || created.isPinned !== isPinned.value || created.icon !== icon.value) {
          latest = await notesApi.update(created.id, { color: color.value, isPinned: isPinned.value, icon: icon.value })
        }
        options.onSaved(latest)
        return { ok: true, version: created.version }
      }
      const saved = await notesApi.update(id.value, { ...draft, baseVersion })
      options.onSaved(saved)
      return { ok: true, version: saved.version }
    } catch (error) {
      return failure(error)
    }
  }

  const autosave = new Autosave({ version: options.note?.version ?? 0, save, onChange: (s) => (snapshot.value = s) })

  async function patchMeta(patch: { color?: NoteColor; isPinned?: boolean; icon?: NoteIcon }, revert: () => void) {
    if (!id.value) return
    try {
      options.onSaved(await notesApi.update(id.value, patch))
    } catch {
      revert()
    }
  }

  return {
    id,
    color,
    isPinned,
    icon,
    snapshot,
    edit(patch: Draft) {
      if (patch.title !== undefined) title = patch.title
      if (patch.content !== undefined) contentBlank = extractPlainText(patch.content) === ''
      autosave.edit(patch)
    },
    flush: () => autosave.flush(),
    retry: () => autosave.retry(),
    keepMine: () => autosave.keepMine(),
    adoptServer(note: Note) {
      title = note.title
      contentBlank = note.contentText === ''
      autosave.adopt(note)
    },
    setColor(next: NoteColor) {
      const previous = color.value
      color.value = next
      void patchMeta({ color: next }, () => (color.value = previous))
    },
    setIcon(next: NoteIcon) {
      const previous = icon.value
      icon.value = next
      void patchMeta({ icon: next }, () => (icon.value = previous))
    },
    togglePin() {
      const previous = isPinned.value
      isPinned.value = !previous
      void patchMeta({ isPinned: !previous }, () => (isPinned.value = previous))
    },
    /** Saves everything. A note left completely empty is deleted so quick capture never leaves junk behind. */
    async finish(): Promise<'saved' | 'discarded' | 'failed'> {
      const saved = await autosave.flush()
      if (!saved) return 'failed'
      if (id.value && title.trim() === '' && contentBlank) {
        const gone = id.value
        await notesApi.remove(gone).catch(() => undefined)
        options.onRemoved?.(gone)
        return 'discarded'
      }
      return 'saved'
    },
    dispose: () => autosave.dispose(),
    get hasContent() {
      return title.trim() !== '' || !contentBlank
    },
  }
}

export const blankDoc = (doc: TipTapDoc | undefined) => !doc || extractPlainText(doc) === ''
