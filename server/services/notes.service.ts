import { and, desc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import type { SQLiteUpdateSetSource } from 'drizzle-orm/sqlite-core'
import { EMPTY_DOC, extractPlainText } from '@shared/doc'
import { LIMITS, type CreateNoteInput, type Note, type NoteSummary, type UpdateNoteInput } from '@shared/note'
import { notes, type NoteRow } from '../db/schema'
import { ApiError } from '../lib/errors'

export type Db = ReturnType<typeof makeDb>
export const makeDb = (d1: D1Database) => drizzle(d1)

const toNote = (row: NoteRow): Note => ({
  id: row.id,
  title: row.title,
  content: JSON.parse(row.contentJson),
  contentText: row.contentText,
  isPinned: row.isPinned,
  color: row.color,
  icon: row.icon,
  version: row.version,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/** Escapes LIKE wildcards so a search for "50%" matches the literal text. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`

const owned = (ownerId: string, id: string) => and(eq(notes.id, id), eq(notes.ownerId, ownerId))

/** The words of a search, at most six. Each one must appear in the title or the body, in any order. */
export const searchTerms = (q?: string) => (q ? q.split(/\s+/).filter(Boolean).slice(0, 6) : [])

export async function listNotes(db: Db, ownerId: string, q?: string): Promise<NoteSummary[]> {
  const terms = searchTerms(q)
  const matches = terms.map((t) => sql`(${notes.title} LIKE ${likePattern(t)} ESCAPE '\\' OR ${notes.contentText} LIKE ${likePattern(t)} ESCAPE '\\')`)
  // With a search, the preview starts just before the first match so you see why the note was found.
  const at = terms[0] ? sql`instr(lower(${notes.contentText}), lower(${terms[0]}))` : undefined
  const preview = at
    ? sql<string>`(CASE WHEN ${at} > 61 THEN '…' ELSE '' END) || substr(${notes.contentText}, max(1, ${at} - 60), ${LIMITS.previewMax})`
    : sql<string>`substr(${notes.contentText}, 1, ${LIMITS.previewMax})`
  const rows = await db
    .select({
      id: notes.id,
      title: notes.title,
      isPinned: notes.isPinned,
      color: notes.color,
      icon: notes.icon,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
      preview,
    })
    .from(notes)
    .where(and(eq(notes.ownerId, ownerId), ...matches))
    .orderBy(desc(notes.isPinned), desc(notes.updatedAt), desc(notes.id))
  return rows
}

export async function getNote(db: Db, ownerId: string, id: string): Promise<Note> {
  const [row] = await db.select().from(notes).where(owned(ownerId, id)).limit(1)
  if (!row) throw new ApiError('NOT_FOUND', 'Note not found.')
  return toNote(row)
}

export async function createNote(db: Db, ownerId: string, input: CreateNoteInput): Promise<Note> {
  const [{ total } = { total: 0 }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(notes)
    .where(eq(notes.ownerId, ownerId))
  if (total >= LIMITS.notesPerWorkspace) {
    throw new ApiError('LIMIT_REACHED', `You can keep up to ${LIMITS.notesPerWorkspace} notes. Delete some to add more.`)
  }
  const content = input.content ?? EMPTY_DOC
  const now = Date.now()
  const [row] = await db
    .insert(notes)
    .values({
      id: crypto.randomUUID(),
      ownerId,
      title: input.title ?? '',
      contentJson: JSON.stringify(content),
      contentText: extractPlainText(content, LIMITS.contentTextMax),
      isPinned: input.isPinned ?? false,
      color: input.color ?? 'default',
      icon: input.icon ?? 'none',
      version: 1,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
  if (!row) throw new ApiError('INTERNAL_ERROR', 'Could not create the note.')
  return toNote(row)
}

export async function updateNote(db: Db, ownerId: string, id: string, input: UpdateNoteInput): Promise<Note> {
  const editsContent = input.title !== undefined || input.content !== undefined
  const set: SQLiteUpdateSetSource<typeof notes> = {}
  if (input.isPinned !== undefined) set.isPinned = input.isPinned
  if (input.color !== undefined) set.color = input.color
  if (input.icon !== undefined) set.icon = input.icon
  if (input.title !== undefined) set.title = input.title
  if (input.content !== undefined) {
    set.contentJson = JSON.stringify(input.content)
    set.contentText = extractPlainText(input.content, LIMITS.contentTextMax)
  }
  // Pin and colour changes are not edits: they keep updatedAt and version so they never invalidate an open editor.
  if (editsContent) {
    set.updatedAt = Date.now()
    set.version = sql`${notes.version} + 1`
  }

  // Compare-and-swap on version: a save built from an older version matches no row and is rejected.
  const guard = editsContent ? and(owned(ownerId, id), eq(notes.version, input.baseVersion ?? -1)) : owned(ownerId, id)
  const [row] = await db.update(notes).set(set).where(guard).returning()
  if (row) return toNote(row)

  const current = await getNote(db, ownerId, id)
  throw new ApiError('CONFLICT', 'This note was changed somewhere else.', { current })
}

export async function deleteNote(db: Db, ownerId: string, id: string): Promise<void> {
  const rows = await db.delete(notes).where(owned(ownerId, id)).returning({ id: notes.id })
  if (rows.length === 0) throw new ApiError('NOT_FOUND', 'Note not found.')
}
