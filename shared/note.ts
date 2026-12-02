import type { TipTapDoc } from './doc'

export const LIMITS = {
  titleMax: 120,
  queryMax: 100,
  contentJsonMax: 400_000,
  contentTextMax: 100_000,
  previewMax: 240,
  notesPerWorkspace: 500,
} as const

export const NOTE_COLORS = ['default', 'yellow', 'pink', 'blue', 'green', 'purple', 'teal'] as const
export type NoteColor = (typeof NOTE_COLORS)[number]

export const NOTE_ICONS = [
  'none', 'notes', 'bulb', 'star', 'heart', 'bookmark', 'flag', 'calendar', 'bolt', 'cart', 'leaf', 'plane',
  'book', 'home', 'briefcase', 'gift', 'camera', 'target', 'trophy', 'bell', 'map', 'flame', 'school', 'soup',
] as const
export type NoteIcon = (typeof NOTE_ICONS)[number]

export interface Note {
  id: string
  title: string
  content: TipTapDoc
  contentText: string
  isPinned: boolean
  color: NoteColor
  icon: NoteIcon
  version: number
  createdAt: number
  updatedAt: number
}

export type NoteSummary = Pick<Note, 'id' | 'title' | 'isPinned' | 'color' | 'icon' | 'createdAt' | 'updatedAt'> & {
  preview: string
}

export interface CreateNoteInput {
  title?: string
  content?: TipTapDoc
  isPinned?: boolean
  color?: NoteColor
  icon?: NoteIcon
}

export interface UpdateNoteInput {
  title?: string
  content?: TipTapDoc
  isPinned?: boolean
  color?: NoteColor
  icon?: NoteIcon
  baseVersion?: number
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'MALFORMED_REQUEST'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'LIMIT_REACHED'
  | 'PAYLOAD_TOO_LARGE'
  | 'FORBIDDEN'
  | 'INTERNAL_ERROR'

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode
    message: string
    fields?: Record<string, string>
    current?: Note
  }
}
