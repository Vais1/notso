import type { NoteColor, NoteSummary } from '@shared/note'

export type SortKey = 'edited' | 'created' | 'title'

/** Every view reports the same note actions, so the page wires them once. */
export interface NoteViewEmits {
  (e: 'open', note: NoteSummary, element: HTMLElement): void
  (e: 'pin', note: NoteSummary, pinned: boolean): void
  (e: 'color', note: NoteSummary, color: NoteColor): void
  (e: 'duplicate', note: NoteSummary): void
  (e: 'delete', note: NoteSummary): void
}

export const COLOR_LABELS: Record<NoteColor, string> = { default: 'Plain', yellow: 'Yellow', pink: 'Pink', blue: 'Blue', green: 'Green', purple: 'Purple', teal: 'Teal' }
