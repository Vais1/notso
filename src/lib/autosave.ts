import type { TipTapDoc } from '@shared/doc'
import type { Note } from '@shared/note'

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error' | 'conflict'

export interface Draft {
  title?: string
  content?: TipTapDoc
}

export type SaveResult =
  | { ok: true; version: number }
  | { ok: false; kind: 'conflict'; current: Note }
  | { ok: false; kind: 'error'; message: string }

export interface AutosaveOptions {
  version: number
  save: (draft: Draft, baseVersion: number) => Promise<SaveResult>
  onChange: (snapshot: AutosaveSnapshot) => void
  debounceMs?: number
}

export interface AutosaveSnapshot {
  status: SaveStatus
  message: string
  conflict: Note | null
  savedAt: number | null
}

const hasPending = (draft: Draft) => draft.title !== undefined || draft.content !== undefined

/**
 * One note's save queue. Invariants:
 *  - at most one request is in flight, so responses cannot arrive out of order;
 *  - each request carries the version returned by the previous one (server rejects anything older);
 *  - edits made while saving are merged field by field and sent next, newest wins;
 *  - "saved" is only reported after the server confirms and nothing newer is waiting.
 */
export class Autosave {
  private pending: Draft = {}
  private timer: ReturnType<typeof setTimeout> | undefined
  private inflight: Promise<void> | null = null
  private version: number
  private disposed = false
  private snapshot: AutosaveSnapshot = { status: 'saved', message: '', conflict: null, savedAt: null }

  constructor(private readonly options: AutosaveOptions) {
    this.version = options.version
  }

  get status(): SaveStatus {
    return this.snapshot.status
  }

  edit(patch: Draft): void {
    if (this.disposed) return
    this.pending = { ...this.pending, ...patch }
    if (this.snapshot.status === 'conflict') return
    if (this.snapshot.status !== 'saving') this.set({ status: 'dirty', message: '' })
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.run(), this.options.debounceMs ?? 700)
  }

  /** Sends anything pending now. Resolves true only when the server holds everything the user typed. */
  async flush(): Promise<boolean> {
    clearTimeout(this.timer)
    await this.run()
    return this.snapshot.status === 'saved'
  }

  retry(): Promise<void> {
    return this.snapshot.status === 'error' ? this.run() : Promise.resolve()
  }

  /** The user chose their local text over the newer server copy: rebase onto it and save. */
  keepMine(): Promise<void> {
    if (this.snapshot.status !== 'conflict' || !this.snapshot.conflict) return Promise.resolve()
    this.version = this.snapshot.conflict.version
    this.set({ status: 'dirty', message: '', conflict: null })
    return this.run()
  }

  /** The user chose the server copy: drop local edits and continue from its version. */
  adopt(note: Pick<Note, 'version'>): void {
    clearTimeout(this.timer)
    this.pending = {}
    this.version = note.version
    this.set({ status: 'saved', message: '', conflict: null })
  }

  dispose(): void {
    this.disposed = true
    clearTimeout(this.timer)
  }

  private run(): Promise<void> {
    clearTimeout(this.timer)
    if (this.inflight) return this.inflight
    if (!hasPending(this.pending) || this.snapshot.status === 'conflict') return Promise.resolve()

    const draft = this.pending
    this.pending = {}
    this.set({ status: 'saving', message: '' })

    this.inflight = this.options
      .save(draft, this.version)
      .catch((): SaveResult => ({ ok: false, kind: 'error', message: 'Could not save. Please try again.' }))
      .then((result) => {
        this.inflight = null
        if (result.ok) {
          this.version = result.version
          if (hasPending(this.pending)) {
            this.set({ status: 'dirty', message: '' })
            return this.run()
          }
          this.set({ status: 'saved', message: '', savedAt: Date.now() })
          return
        }
        this.pending = { ...draft, ...this.pending }
        if (result.kind === 'conflict') this.set({ status: 'conflict', message: '', conflict: result.current })
        else this.set({ status: 'error', message: result.message })
      })
    return this.inflight
  }

  private set(next: Partial<AutosaveSnapshot>): void {
    if (this.disposed) return
    this.snapshot = { ...this.snapshot, ...next }
    this.options.onChange(this.snapshot)
  }
}
