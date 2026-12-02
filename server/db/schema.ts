import { sql } from 'drizzle-orm'
import { NOTE_COLORS, NOTE_ICONS } from '../../shared/note'
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const notes = sqliteTable(
  'notes',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull().default(''),
    contentJson: text('content_json').notNull(),
    contentText: text('content_text').notNull().default(''),
    isPinned: integer('is_pinned', { mode: 'boolean' }).notNull().default(false),
    color: text('color', { enum: NOTE_COLORS }).notNull().default('default'),
    icon: text('icon', { enum: NOTE_ICONS }).notNull().default('none'),
    version: integer('version').notNull().default(1),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    index('notes_owner_order_idx').on(t.ownerId, t.isPinned, t.updatedAt),
    check('notes_is_pinned_check', sql`${t.isPinned} IN (0, 1)`),
    check('notes_color_check', sql.raw(`"notes"."color" IN (${NOTE_COLORS.map((c) => `'${c}'`).join(', ')})`)),
  ],
)

export type NoteRow = typeof notes.$inferSelect
